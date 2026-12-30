"use server";

import { POS_CARD_CHECKOUT_METHOD } from "@/lib/pos-card-payment";
import { accountAllowsCredit } from "@/lib/admin-account-modules";
import { logAdminActivity } from "@/lib/admin-activity-log";
import {
  activityStockTraceToMetadata,
  buildPosSaleStockTrace,
} from "@/lib/activity-log-stock";
import { formatCop } from "@/lib/money";
import {
  posPricePolicyFromConfig,
  posUnitBelowCost,
} from "@/lib/product-vat-price";
import { buildQuotationEmailHtml } from "@/lib/quotation-email";
import {
  assertCashRegisterOpenForStaff,
  requireAdminPermission,
} from "@/lib/require-admin-permission";
import { sendHtmlEmail } from "@/lib/email/send";
import { insertOrderCreditPayments } from "@/lib/insert-order-credit-payments";
import { isDefaultPosCustomerName } from "@/lib/pos-default-customer";
import { POS_CREDIT_REF } from "@/lib/order-credit";
import {
  expandKitLinesToProductQty,
  kitSaleBelowCost,
  type KitComponentDeduction,
  type ProductKitRow,
} from "@/lib/product-kits";
import { fetchOpenCashSession } from "@/lib/cash-register";
import { fetchCurrentBranchInventoryMap } from "@/lib/branch-inventory";
import { fetchKitsByIdsWithItems } from "@/lib/load-product-kits";
import {
  allocateAvailableStock,
  encodeQuotationStockNotices,
  type QuotationStockNotice,
} from "@/lib/quotation-stock-notice";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getTenantBrandForRequest } from "@/lib/tenant-context";
import { ventaNumeroReferencia } from "@/lib/ventas-sales";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

function redirectOrder(orderId: string, error?: string): never {
  if (error) {
    redirect(`/admin/orders/${orderId}?error=${encodeURIComponent(error)}`);
  }
  redirect(`/admin/orders/${orderId}`);
}

/**
 * Convierte cotización → venta pagada: descuenta stock y marca paid.
 */
export async function convertQuotationToSaleAction(formData: FormData) {
  const perm = await requireAdminPermission("ventas_crear");
  const { userId } = perm;
  await assertCashRegisterOpenForStaff();
  const supabase = await createSupabaseServerClient();
  const actorSession = await fetchOpenCashSession(supabase);
  const cashRegisterSessionId = actorSession?.id ?? null;

  const orderId = String(formData.get("order_id") ?? "").trim();
  const paymentMethod = String(formData.get("payment_method") ?? "").trim();
  if (!orderId) redirect("/admin/ventas");
  if (
    paymentMethod !== "cash" &&
    paymentMethod !== "transfer" &&
    paymentMethod !== "card" &&
    paymentMethod !== "mixed" &&
    paymentMethod !== "credit"
  ) {
    redirectOrder(orderId, "payment");
  }
  const paidByCard =
    paymentMethod === "card" ||
    (paymentMethod === "mixed" &&
      String(formData.get("mixed_electronic_method") ?? "") === "card");
  if (paymentMethod === "credit" && !accountAllowsCredit(perm.permissions)) {
    redirectOrder(orderId, "credit_forbidden");
  }

  const mixedCash = Math.floor(
    Number.parseInt(String(formData.get("mixed_cash_cents") ?? "0"), 10) || 0,
  );
  const mixedTransfer = Math.floor(
    Number.parseInt(String(formData.get("mixed_transfer_cents") ?? "0"), 10) || 0,
  );
  const creditCash = Math.max(
    0,
    Math.floor(
      Number.parseInt(String(formData.get("credit_cash_cents") ?? "0"), 10) || 0,
    ),
  );
  const creditTransfer = Math.max(
    0,
    Math.floor(
      Number.parseInt(String(formData.get("credit_transfer_cents") ?? "0"), 10) ||
        0,
    ),
  );

  const { data: order, error: oErr } = await supabase
    .from("orders")
    .select(
      "id,status,total_cents,customer_id,customer_name,wompi_reference",
    )
    .eq("id", orderId)
    .maybeSingle();

  if (oErr || !order) redirectOrder(orderId, "missing");
  if (String(order.status) !== "quotation") {
    redirectOrder(orderId, "not_quotation");
  }

  const totalCents = Math.max(0, Math.floor(Number(order.total_cents ?? 0)));
  if (paymentMethod === "mixed" && mixedCash + mixedTransfer !== totalCents) {
    redirectOrder(orderId, "payment");
  }
  if (paymentMethod === "credit") {
    if (isDefaultPosCustomerName(String(order.customer_name ?? ""))) {
      redirectOrder(orderId, "credit_customer");
    }
    if (creditCash + creditTransfer >= totalCents) {
      redirectOrder(orderId, "credit_full");
    }
  }

  const { data: items, error: iErr } = await supabase
    .from("order_items")
    .select(
      "id,product_id,kit_id,quantity,unit_price_cents,product_name_snapshot,stock_deducted_local",
    )
    .eq("order_id", orderId);

  if (iErr || !items) redirectOrder(orderId, "db");

  const productLines = (items ?? [])
    .filter((r) => r.product_id)
    .map((r) => ({
      productId: String(r.product_id),
      quantity: Math.max(0, Math.floor(Number(r.quantity ?? 0))),
      name: String(r.product_name_snapshot ?? "Producto"),
    }))
    .filter((r) => r.quantity > 0);

  const kitLines = (items ?? [])
    .filter((r) => r.kit_id)
    .map((r) => ({
      kitId: String(r.kit_id),
      quantity: Math.max(0, Math.floor(Number(r.quantity ?? 0))),
      name: String(r.product_name_snapshot ?? "Kit"),
    }))
    .filter((r) => r.quantity > 0);

  const kitIds = [...new Set(kitLines.map((k) => k.kitId))];
  const kitsLoaded =
    kitIds.length > 0
      ? await fetchKitsByIdsWithItems(supabase, kitIds)
      : ([] as ProductKitRow[]);
  const kitsById = new Map(kitsLoaded.map((k) => [k.id, k]));

  const { data: tenantCfg, error: tenantErr } = await supabase
    .from("tenants")
    .select("storefront_config")
    .eq("id", perm.tenantId)
    .maybeSingle();
  if (tenantErr) redirectOrder(orderId, "db");
  const pricePolicy = posPricePolicyFromConfig(tenantCfg?.storefront_config);
  if (!pricePolicy.allowBelowCost) {
    for (const row of items) {
      const kit = row.kit_id ? kitsById.get(String(row.kit_id)) : undefined;
      if (kit && kitSaleBelowCost(Number(row.unit_price_cents ?? 0), kit.items ?? [])) {
        redirectOrder(orderId, "below_cost");
      }
    }
  }

  const qtyByProduct = new Map<string, number>();
  for (const l of productLines) {
    qtyByProduct.set(l.productId, (qtyByProduct.get(l.productId) ?? 0) + l.quantity);
  }
  const expanded = expandKitLinesToProductQty(
    kitLines.map((k) => ({ kitId: k.kitId, quantity: k.quantity })),
    kitsById,
  );
  for (const [pid, qty] of expanded) {
    qtyByProduct.set(pid, (qtyByProduct.get(pid) ?? 0) + qty);
  }

  const productIds = [...qtyByProduct.keys()];
  const productById = new Map<
    string,
    { id: string; name: string; stock_local: number | null; stock_warehouse: number | null }
  >();
  if (productIds.length > 0) {
    const { data: products, error: pErr } = await supabase
      .from("products")
      .select("id,name,cost_cents,has_vat,stock_local,stock_warehouse")
      .in("id", productIds);
    if (pErr || !products) redirectOrder(orderId, "db");
    // El costo pudo subir desde que se guardó la cotización.
    if (!pricePolicy.allowBelowCost) {
      const byId = new Map(products.map((p) => [String(p.id), p]));
      for (const row of items) {
        const p = row.product_id ? byId.get(String(row.product_id)) : undefined;
        if (
          p &&
          Number(row.quantity ?? 0) > 0 &&
          posUnitBelowCost(Number(row.unit_price_cents ?? 0), p.cost_cents, p.has_vat)
        ) {
          redirectOrder(orderId, "below_cost");
        }
      }
    }
    const inventory = await fetchCurrentBranchInventoryMap(
      supabase,
      products.map((product) => String(product.id)),
    );
    for (const p of products ?? []) {
      productById.set(String(p.id), {
        id: String(p.id),
        name: String(p.name ?? "Producto"),
        stock_local: inventory.get(String(p.id)) ?? 0,
        stock_warehouse: 0,
      });
    }
  }

  const working = new Map<string, { local: number; warehouse: number }>();
  for (const [pid, p] of productById) {
    working.set(pid, {
      local: Math.max(0, Math.floor(Number(p.stock_local ?? 0))),
      warehouse: Math.max(0, Math.floor(Number(p.stock_warehouse ?? 0))),
    });
  }

  const stockNotices: QuotationStockNotice[] = [];

  function takeFromWorking(
    pid: string,
    need: number,
    fallbackName: string,
  ): { takeL: number; takeW: number } {
    const p = productById.get(pid);
    const bin = working.get(pid) ?? { local: 0, warehouse: 0 };
    const hadLocal = bin.local;
    const hadWarehouse = bin.warehouse;
    const alloc = allocateAvailableStock(need, hadLocal, hadWarehouse);
    bin.local -= alloc.takeL;
    bin.warehouse -= alloc.takeW;
    working.set(pid, bin);
    if (hadLocal < need) {
      stockNotices.push({
        name: p?.name ?? fallbackName,
        need,
        hadLocal,
        hadWarehouse,
        tookLocal: alloc.takeL,
        tookWarehouse: alloc.takeW,
      });
    }
    return { takeL: alloc.takeL, takeW: alloc.takeW };
  }

  type ProductLineDeduction = {
    itemId: string;
    productId: string;
    name: string;
    takeL: number;
    takeW: number;
  };
  const productLineDeductions: ProductLineDeduction[] = [];
  const kitDeductionsByItemId = new Map<string, KitComponentDeduction[]>();

  for (const row of items ?? []) {
    if (!row.product_id) continue;
    const qty = Math.max(0, Math.floor(Number(row.quantity ?? 0)));
    if (qty < 1) continue;
    const pid = String(row.product_id);
    const name = String(row.product_name_snapshot ?? "Producto");
    const took = takeFromWorking(pid, qty, name);
    productLineDeductions.push({
      itemId: String(row.id),
      productId: pid,
      name,
      takeL: took.takeL,
      takeW: took.takeW,
    });
  }

  for (const kl of kitLines) {
    const kit = kitsById.get(kl.kitId);
    const item = (items ?? []).find((r) => String(r.kit_id) === kl.kitId);
    if (!kit || !item) continue;
    const deductions = (kit.items ?? []).map((comp) => {
      const pid = String(comp.product_id);
      const perKit = Math.max(1, Math.floor(Number(comp.quantity ?? 0)));
      const need = perKit * Math.max(1, Math.floor(kl.quantity));
      const name = String(comp.products?.name ?? kl.name);
      const took = takeFromWorking(pid, need, name);
      return {
        product_id: pid,
        stock_deducted_local: took.takeL,
        stock_deducted_warehouse: took.takeW,
      };
    });
    kitDeductionsByItemId.set(String(item.id), deductions);
  }

  async function undoStockDecrement() {
    for (const [pid, orig] of productById) {
      await supabase.rpc("set_product_branch_stock", {
        p_product_id: pid,
        p_quantity: Math.max(0, Math.floor(Number(orig.stock_local ?? 0))),
      });
    }
    for (const row of items ?? []) {
      if (!row.product_id && !row.kit_id) continue;
      await supabase
        .from("order_items")
        .update({
          stock_deducted_local: 0,
          stock_deducted_warehouse: 0,
          kit_component_deductions: null,
        })
        .eq("id", row.id);
    }
    await supabase
      .from("orders")
      .update({ stock_deducted_at: null })
      .eq("id", orderId);
  }

  for (const line of productLineDeductions) {
    const { data: marked, error: markErr } = await supabase
      .from("order_items")
      .update({
        stock_deducted_local: line.takeL,
        stock_deducted_warehouse: line.takeW,
      })
      .eq("id", line.itemId)
      .select("id")
      .maybeSingle();
    if (markErr || !marked?.id) {
      console.error("convertQuotationToSaleAction mark product stock", markErr);
      await undoStockDecrement();
      redirectOrder(orderId, "db");
    }
  }

  for (const [itemId, deductions] of kitDeductionsByItemId) {
    const { data: kitMarked, error: kitMarkErr } = await supabase
      .from("order_items")
      .update({ kit_component_deductions: deductions })
      .eq("id", itemId)
      .select("id")
      .maybeSingle();
    if (kitMarkErr || !kitMarked?.id) {
      console.error("convertQuotationToSaleAction mark kit stock", kitMarkErr);
      await undoStockDecrement();
      redirectOrder(orderId, "db");
    }
  }

  const { error: stockErr } = await supabase.rpc(
    "decrement_order_branch_inventory",
    {
      p_order_id: orderId,
      p_items: [...qtyByProduct.entries()].map(([product_id, quantity]) => ({
        product_id,
        quantity,
      })),
    },
  );
  if (stockErr) {
    console.error("convertQuotationToSaleAction branch stock", stockErr);
    await undoStockDecrement();
    redirectOrder(orderId, "stock");
  }

  const { data: paidRow, error: updErr } = await supabase
    .from("orders")
    .update({
      status: "paid",
      wompi_reference:
        paymentMethod === "credit"
          ? POS_CREDIT_REF
          : paymentMethod === "card"
            ? "POS:transfer"
            : `POS:${paymentMethod}`,
      ...(paidByCard
        ? { checkout_payment_method: POS_CARD_CHECKOUT_METHOD }
        : {}),
      ...(paymentMethod === "mixed"
        ? {
            pos_mixed_cash_cents: mixedCash,
            pos_mixed_transfer_cents: mixedTransfer,
          }
        : {
            pos_mixed_cash_cents: null,
            pos_mixed_transfer_cents: null,
          }),
      ...(cashRegisterSessionId
        ? { cash_register_session_id: cashRegisterSessionId }
        : {}),
    })
    .eq("id", orderId)
    .eq("status", "quotation")
    .select("id")
    .maybeSingle();

  if (updErr || !paidRow?.id) {
    console.error("convertQuotationToSaleAction update", updErr);
    await undoStockDecrement();
    redirectOrder(orderId, "db");
  }

  if (paymentMethod === "credit") {
    const payRows = [
      ...(creditCash > 0
        ? [{ amountCents: creditCash, paymentMethod: "cash" as const }]
        : []),
      ...(creditTransfer > 0
        ? [{ amountCents: creditTransfer, paymentMethod: "transfer" as const }]
        : []),
    ];
    if (payRows.length > 0) {
      const payResult = await insertOrderCreditPayments(supabase, {
        orderId,
        createdBy: userId,
        payments: payRows,
        cashRegisterSessionId,
      });
      if (payResult !== "ok") {
        console.error("convertQuotationToSaleAction credit payments");
      }
    }
  }

  const stockTrace = buildPosSaleStockTrace({
    productLines: productLineDeductions.map((l) => ({
      productId: l.productId,
      name: l.name,
      quantity: l.takeL + l.takeW,
      deductedLocal: l.takeL,
      deductedWarehouse: l.takeW,
    })),
    kitLines: kitLines.flatMap((kl) => {
      const kit = kitsById.get(kl.kitId);
      if (!kit) return [];
      const item = (items ?? []).find((r) => String(r.kit_id) === kl.kitId);
      const deductions = item
        ? (kitDeductionsByItemId.get(String(item.id)) ?? [])
        : [];
      const productNames = new Map(
        (kit.items ?? []).map((row) => [
          String(row.product_id),
          String(row.products?.name ?? "Producto"),
        ]),
      );
      return [
        {
          kitName: kl.name,
          deductions,
          productNames,
        },
      ];
    }),
    stockByProductId: productById,
  });

  void logAdminActivity(supabase, {
    actorId: userId,
    actionType: "sale_created",
    entityType: "order",
    entityId: orderId,
    summary: `Cotización facturada · ${String(order.customer_name ?? "Cliente")} · ${formatCop(totalCents)}`,
    metadata: {
      from_quotation: true,
      payment_method: paymentMethod,
      total_cents: totalCents,
      ...(paymentMethod === "credit"
        ? {
            credit_cash_cents: creditCash,
            credit_transfer_cents: creditTransfer,
          }
        : {}),
      stock_shortages: stockNotices,
      ...activityStockTraceToMetadata(stockTrace),
    },
  });

  revalidatePath("/admin/ventas");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/caja");
  if (paymentMethod === "credit") {
    revalidatePath("/admin/creditos");
    revalidatePath(`/admin/creditos/${orderId}`);
  }
  const qs = new URLSearchParams({ facturada: "1" });
  if (stockNotices.length > 0) {
    qs.set("stock", encodeQuotationStockNotices(stockNotices));
  }
  redirect(
    paymentMethod === "credit"
      ? `/admin/creditos/${orderId}?${qs.toString()}`
      : `/admin/orders/${orderId}?${qs.toString()}`,
  );
}

export async function sendQuotationEmailAction(formData: FormData): Promise<
  | { ok: true }
  | { ok: false; error: string }
> {
  await requireAdminPermission("ventas_crear");
  const supabase = await createSupabaseServerClient();
  const orderId = String(formData.get("order_id") ?? "").trim();
  const toOverride = String(formData.get("to_email") ?? "").trim().toLowerCase();

  if (!orderId) return { ok: false, error: "missing" };

  const { data: order } = await supabase
    .from("orders")
    .select(
      "id,status,total_cents,customer_name,customer_email,created_at,currency",
    )
    .eq("id", orderId)
    .maybeSingle();

  if (!order || String(order.status) !== "quotation") {
    return { ok: false, error: "not_quotation" };
  }

  const to =
    toOverride ||
    (order.customer_email && !String(order.customer_email).includes("@local.invalid")
      ? String(order.customer_email).trim().toLowerCase()
      : "");

  if (!to || !to.includes("@")) {
    return { ok: false, error: "no_email" };
  }

  const { data: items } = await supabase
    .from("order_items")
    .select("product_name_snapshot,quantity,unit_price_cents")
    .eq("order_id", orderId);

  const invoiceRef = ventaNumeroReferencia(orderId);
  const brand = await getTenantBrandForRequest();
  const { subject, html, text } = buildQuotationEmailHtml({
    invoiceRef,
    customerName: String(order.customer_name ?? "Cliente"),
    createdAt: order.created_at ? String(order.created_at) : null,
    totalCents: Math.max(0, Math.floor(Number(order.total_cents ?? 0))),
    brand,
    lines: (items ?? []).map((it) => ({
      name: String(it.product_name_snapshot ?? "Producto"),
      quantity: Math.max(0, Math.floor(Number(it.quantity ?? 0))),
      unitPriceCents: Math.max(0, Math.floor(Number(it.unit_price_cents ?? 0))),
    })),
  });

  const result = await sendHtmlEmail({ to, subject, html, text });
  if (!result.ok) return { ok: false, error: result.error };
  return { ok: true };
}
