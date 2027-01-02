"use server";

import { randomUUID } from "node:crypto";
import type { AbonoFormState } from "@/components/admin/AbonoButton";
import {
  verifyInsertedRowInDev,
  verifyRowCountAtLeastInDev,
} from "@/lib/admin-insert-verify";
import { todayYmdInReportStore } from "@/lib/admin-report-range";
import {
  EXPENSE_CONCEPT_SUPPLIER_PAYMENT,
  mapSupplierPaymentMethodToExpense,
} from "@/lib/expense-concepts";
import { fetchOpenCashSession } from "@/lib/cash-register";
import {
  assertActionPermission,
  assertCashRegisterOpenForStaff,
} from "@/lib/require-admin-permission";
import {
  DEFAULT_SUPPLIER_VAT_BPS,
  supplierInvoiceFolioFromIssueDate,
  supplierLineGrossCents,
  supplierLineNetCents,
} from "@/lib/supplier-invoices";
import { formatCop } from "@/lib/money";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

function revalidateSupplierPaths(supplierId: string, invoiceId?: string) {
  revalidatePath("/admin/proveedores");
  revalidatePath(`/admin/proveedores/${supplierId}`);
  revalidatePath("/admin/egresos");
  revalidatePath("/admin/caja");
  if (invoiceId) {
    revalidatePath(`/admin/proveedores/${supplierId}/facturas/${invoiceId}`);
  }
}

export type SupplierFormState = { error: string | null };

function supplierFieldsFromForm(formData: FormData) {
  const text = (key: string) => String(formData.get(key) ?? "").trim() || null;
  return {
    name: String(formData.get("name") ?? "").trim(),
    phone: text("phone"),
    email: text("email")?.toLowerCase() ?? null,
    document_id: text("document_id"),
    address: text("address"),
    notes: text("notes"),
  };
}

export async function createSupplierAction(
  _prev: SupplierFormState,
  formData: FormData,
): Promise<SupplierFormState> {
  await assertActionPermission("proveedores_ver");
  const supabase = await createSupabaseServerClient();
  const fields = supplierFieldsFromForm(formData);
  if (!fields.name) return { error: "Escribe el nombre del proveedor." };

  const { data, error } = await supabase
    .from("suppliers")
    .insert(fields)
    .select("id")
    .single();
  const supplierId = data?.id ? String(data.id) : "";
  if (
    error ||
    !supplierId ||
    !(await verifyInsertedRowInDev(supabase, "suppliers", supplierId))
  ) {
    if (error) console.error("createSupplierAction", error.message);
    return { error: "No se pudo crear el proveedor. Inténtalo otra vez." };
  }
  revalidatePath("/admin/proveedores");
  redirect(
    String(formData.get("next") ?? "") === "orden"
      ? `/admin/proveedores/nueva-orden?proveedor=${supplierId}`
      : `/admin/proveedores/${supplierId}`,
  );
}

export async function updateSupplierAction(
  supplierId: string,
  _prev: SupplierFormState,
  formData: FormData,
): Promise<SupplierFormState> {
  await assertActionPermission("proveedores_ver");
  const supabase = await createSupabaseServerClient();
  const fields = supplierFieldsFromForm(formData);
  if (!fields.name) return { error: "Escribe el nombre del proveedor." };

  const { data, error } = await supabase
    .from("suppliers")
    .update(fields)
    .eq("id", supplierId)
    .select("id")
    .maybeSingle();
  if (error || !data) {
    if (error) console.error("updateSupplierAction", error.message);
    return { error: "No se pudieron guardar los cambios. Inténtalo otra vez." };
  }
  revalidateSupplierPaths(supplierId);
  redirect(`/admin/proveedores/${supplierId}`);
}

type ParsedSupplierLine = {
  productId: string;
  productName: string;
  quantity: number;
  unitPriceCents: number;
  /** Basis points (1900 = 19 %). Omisión: 1900 en cliente; 0 = sin IVA. */
  vatRateBps?: number;
};

export async function createSupplierInvoiceAction(
  _prev: SupplierFormState,
  formData: FormData,
): Promise<SupplierFormState> {
  await assertActionPermission("proveedores_ver");
  const supabase = await createSupabaseServerClient();
  const supplierId = String(formData.get("supplier_id") ?? "").trim();
  const issueDateRaw = String(formData.get("issue_date") ?? "").trim().slice(0, 10);
  const issueDate = /^\d{4}-\d{2}-\d{2}$/.test(issueDateRaw)
    ? issueDateRaw
    : todayYmdInReportStore();
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const rawPayload = String(formData.get("payload") ?? "").trim();
  const invalid = {
    error: "Elige el proveedor y al menos un producto con cantidad y costo.",
  };
  const notSaved = { error: "No se pudo crear la orden. Inténtalo otra vez." };

  if (!supplierId) return invalid;

  let parsed: { lines?: ParsedSupplierLine[] };
  try {
    parsed = JSON.parse(rawPayload) as { lines?: ParsedSupplierLine[] };
  } catch {
    return invalid;
  }
  const rawLines = Array.isArray(parsed.lines) ? parsed.lines : [];
  if (rawLines.length === 0) return invalid;

  const lineRows: {
    product_id: string;
    product_name_snapshot: string;
    quantity: number;
    unit_price_cents: number;
    vat_rate_bps: number;
    sort_order: number;
  }[] = [];
  let totalCents = 0;
  for (let i = 0; i < rawLines.length; i += 1) {
    const l = rawLines[i];
    const pid = String(l?.productId ?? "").trim();
    const name = String(l?.productName ?? "").trim();
    const qty = Math.floor(Number(l?.quantity));
    const unit = Math.floor(Number(l?.unitPriceCents));
    const vatRaw = l?.vatRateBps;
    const vatBps =
      vatRaw === undefined || vatRaw === null || !Number.isFinite(Number(vatRaw))
        ? DEFAULT_SUPPLIER_VAT_BPS
        : Math.max(0, Math.min(10000, Math.floor(Number(vatRaw))));
    if (!pid || !name || qty < 1 || unit < 0) return invalid;
    const net = supplierLineNetCents(qty, unit);
    const gross = supplierLineGrossCents(net, vatBps);
    totalCents += gross;
    lineRows.push({
      product_id: pid,
      product_name_snapshot: name,
      quantity: qty,
      unit_price_cents: unit,
      vat_rate_bps: vatBps,
      sort_order: i,
    });
  }
  if (totalCents <= 0) return invalid;

  const id = randomUUID();
  const folio = supplierInvoiceFolioFromIssueDate(issueDate, id);

  const { data: ins, error: insErr } = await supabase
    .from("supplier_invoices")
    .insert({
      id,
      supplier_id: supplierId,
      folio,
      total_cents: totalCents,
      issue_date: issueDate,
      notes,
    })
    .select("id")
    .single();

  if (insErr || !ins?.id) return notSaved;

  const invId = ins.id;
  const insertLines = lineRows.map((r) => ({
    invoice_id: invId,
    product_id: r.product_id,
    product_name_snapshot: r.product_name_snapshot,
    quantity: r.quantity,
    unit_price_cents: r.unit_price_cents,
    vat_rate_bps: r.vat_rate_bps,
    sort_order: r.sort_order,
  }));

  const { error: lineErr } = await supabase.from("supplier_invoice_lines").insert(insertLines);

  if (lineErr) {
    await supabase.from("supplier_invoices").delete().eq("id", invId);
    return notSaved;
  }

  const productIds = [...new Set(lineRows.map((r) => r.product_id))];
  if (productIds.length > 0) {
    const { error: linkErr } = await supabase
      .from("products")
      .update({ supplier_id: supplierId })
      .in("id", productIds);
    if (linkErr) console.error("createSupplierInvoiceAction supplier link", linkErr);
  }

  if (!(await verifyInsertedRowInDev(supabase, "supplier_invoices", invId))) {
    await supabase.from("supplier_invoice_lines").delete().eq("invoice_id", invId);
    await supabase.from("supplier_invoices").delete().eq("id", invId);
    return notSaved;
  }
  if (
    !(await verifyRowCountAtLeastInDev(
      supabase,
      "supplier_invoice_lines",
      { column: "invoice_id", value: invId },
      lineRows.length,
    ))
  ) {
    await supabase.from("supplier_invoice_lines").delete().eq("invoice_id", invId);
    await supabase.from("supplier_invoices").delete().eq("id", invId);
    return notSaved;
  }

  revalidateSupplierPaths(supplierId, invId);
  redirect(`/admin/proveedores/${supplierId}/facturas/${invId}`);
}

async function retotalSupplierInvoice(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  invoiceId: string,
) {
  const { data: rows } = await supabase
    .from("supplier_invoice_lines")
    .select("quantity,unit_price_cents,vat_rate_bps")
    .eq("invoice_id", invoiceId);
  let total = 0;
  for (const row of rows ?? []) {
    const net = supplierLineNetCents(Number(row.quantity ?? 0), Number(row.unit_price_cents ?? 0));
    total += supplierLineGrossCents(net, Number(row.vat_rate_bps ?? 0));
  }
  await supabase.from("supplier_invoices").update({ total_cents: total }).eq("id", invoiceId);
}

export async function addSupplierInvoiceLinesAction(
  _prev: SupplierFormState,
  formData: FormData,
): Promise<SupplierFormState> {
  await assertActionPermission("proveedores_ver");
  const supabase = await createSupabaseServerClient();
  const invoiceId = String(formData.get("invoice_id") ?? "").trim();
  const supplierId = String(formData.get("supplier_id") ?? "").trim();
  const back = `/admin/proveedores/${supplierId}/facturas/${invoiceId}`;
  const invalid = { error: "Agrega al menos un producto con cantidad y costo." };
  const notSaved = { error: "No se pudieron agregar. Inténtalo otra vez." };
  const rawPayload = String(formData.get("payload") ?? "").trim();
  let parsed: { lines?: ParsedSupplierLine[] };
  try {
    parsed = JSON.parse(rawPayload) as { lines?: ParsedSupplierLine[] };
  } catch {
    return invalid;
  }
  const rawLines = Array.isArray(parsed.lines) ? parsed.lines : [];
  if (!invoiceId || !supplierId || rawLines.length === 0) return invalid;

  const { data: inv } = await supabase
    .from("supplier_invoices")
    .select("id,is_cancelled,receipt_status")
    .eq("id", invoiceId)
    .eq("supplier_id", supplierId)
    .maybeSingle();
  if (!inv || inv.is_cancelled) return notSaved;

  const { count } = await supabase
    .from("supplier_invoice_lines")
    .select("id", { count: "exact", head: true })
    .eq("invoice_id", invoiceId);
  const start = count ?? 0;

  const lineRows: {
    invoice_id: string;
    product_id: string;
    product_name_snapshot: string;
    quantity: number;
    unit_price_cents: number;
    vat_rate_bps: number;
    sort_order: number;
  }[] = [];
  for (let i = 0; i < rawLines.length; i += 1) {
    const l = rawLines[i];
    const pid = String(l?.productId ?? "").trim();
    const name = String(l?.productName ?? "").trim();
    const qty = Math.floor(Number(l?.quantity));
    const unit = Math.floor(Number(l?.unitPriceCents));
    const vatBps = Math.max(0, Math.min(10000, Math.floor(Number(l?.vatRateBps ?? DEFAULT_SUPPLIER_VAT_BPS))));
    if (!pid || !name || qty < 1 || unit < 0) return invalid;
    lineRows.push({
      invoice_id: invoiceId,
      product_id: pid,
      product_name_snapshot: name,
      quantity: qty,
      unit_price_cents: unit,
      vat_rate_bps: vatBps,
      sort_order: start + i,
    });
  }

  const { error } = await supabase.from("supplier_invoice_lines").insert(lineRows);
  if (error) return notSaved;

  await retotalSupplierInvoice(supabase, invoiceId);
  // Lo agregado todavía no ha llegado.
  if (inv.receipt_status === "received") {
    await supabase
      .from("supplier_invoices")
      .update({ receipt_status: "receiving" })
      .eq("id", invoiceId);
  }
  const productIds = [...new Set(lineRows.map((r) => r.product_id))];
  const { error: linkErr } = await supabase
    .from("products")
    .update({ supplier_id: supplierId })
    .in("id", productIds);
  if (linkErr) console.error("addSupplierInvoiceLinesAction supplier link", linkErr);

  revalidateSupplierPaths(supplierId, invoiceId);
  redirect(back);
}

export async function toggleSupplierLineDefectAction(formData: FormData) {
  await assertActionPermission("proveedores_ver");
  const supabase = await createSupabaseServerClient();
  const invoiceId = String(formData.get("invoice_id") ?? "").trim();
  const supplierId = String(formData.get("supplier_id") ?? "").trim();
  const lineId = String(formData.get("line_id") ?? "").trim();
  const isDefective = String(formData.get("is_defective") ?? "") === "1";
  const back = `/admin/proveedores/${supplierId}/facturas/${invoiceId}`;
  if (!invoiceId || !supplierId || !lineId) redirect(`${back}?error=db`);

  const { error } = await supabase
    .from("supplier_invoice_lines")
    .update({ is_defective: isDefective })
    .eq("id", lineId)
    .eq("invoice_id", invoiceId);
  if (error) redirect(`${back}?error=db`);

  revalidateSupplierPaths(supplierId, invoiceId);
  redirect(back);
}

export async function registerSupplierInvoicePaymentAction(
  prev: AbonoFormState,
  formData: FormData,
): Promise<AbonoFormState> {
  const fail = (error: string) => ({ error, saved: prev.saved });
  const notSaved = "No se pudo guardar el abono. Inténtalo otra vez.";
  await assertActionPermission("proveedores_ver");
  const supabase = await createSupabaseServerClient();
  const invoiceId = String(formData.get("invoice_id") ?? "").trim();
  const supplierId = String(formData.get("supplier_id") ?? "").trim();
  const amount = Math.max(0, Math.floor(Number.parseInt(String(formData.get("amount_cents") ?? "0"), 10) || 0));
  const paymentMethod = String(formData.get("payment_method") ?? "transferencia").trim() || "transferencia";
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const expenseMethod = mapSupplierPaymentMethodToExpense(paymentMethod);

  if (!invoiceId || !supplierId || amount <= 0) {
    return fail("Escribe cuánto abonaste.");
  }

  // Efectivo sale de la caja del día: misma regla que egresos manuales.
  if (expenseMethod === "efectivo") {
    await assertCashRegisterOpenForStaff();
  }

  const [{ data: inv }, { data: supplier }] = await Promise.all([
    supabase
      .from("supplier_invoices")
      .select("id,folio,total_cents,is_cancelled")
      .eq("id", invoiceId)
      .eq("supplier_id", supplierId)
      .maybeSingle(),
    supabase.from("suppliers").select("id,name").eq("id", supplierId).maybeSingle(),
  ]);

  if (!inv || inv.is_cancelled || !supplier) {
    return fail("Esta orden no recibe abonos.");
  }

  const { data: pays } = await supabase
    .from("supplier_invoice_payments")
    .select("amount_cents,is_cancelled")
    .eq("invoice_id", invoiceId);
  const paid = (pays ?? []).reduce(
    (s, r) => (r.is_cancelled ? s : s + Number(r.amount_cents ?? 0)),
    0,
  );
  const total = Number(inv.total_cents ?? 0);
  const pending = Math.max(0, total - paid);
  if (amount > pending) {
    return fail(
      `El abono es mayor que la deuda. Hoy debes ${formatCop(pending)}.`,
    );
  }

  const { data: payRow, error } = await supabase
    .from("supplier_invoice_payments")
    .insert({
      invoice_id: invoiceId,
      amount_cents: amount,
      payment_method: paymentMethod,
      notes,
    })
    .select("id")
    .single();

  if (error || !payRow?.id) {
    return fail(notSaved);
  }

  const paymentId = String(payRow.id);
  const supplierName = String(supplier.name ?? "Proveedor").trim() || "Proveedor";
  const folio = String(inv.folio ?? "").trim() || invoiceId.slice(0, 8);
  const noteParts = [`Proveedor ${supplierName}`, `Factura ${folio}`];
  if (notes) noteParts.push(notes);

  const actorSession = await fetchOpenCashSession(supabase);

  const { error: expenseErr } = await supabase.from("store_expenses").insert({
    concept: EXPENSE_CONCEPT_SUPPLIER_PAYMENT,
    category: "insumos",
    amount_cents: amount,
    payment_method: expenseMethod,
    notes: noteParts.join(" · "),
    expense_date: todayYmdInReportStore(),
    supplier_invoice_payment_id: paymentId,
    expense_kind: "egreso",
    expense_scope: "diario",
    ...(actorSession?.id
      ? { cash_register_session_id: actorSession.id }
      : {}),
  });

  if (expenseErr) {
    await supabase.from("supplier_invoice_payments").delete().eq("id", paymentId);
    console.error("registerSupplierInvoicePaymentAction expense", expenseErr);
    return fail(notSaved);
  }

  revalidateSupplierPaths(supplierId, invoiceId);
  return { error: null, saved: prev.saved + 1 };
}

export async function cancelSupplierInvoicePaymentAction(input: {
  paymentId: string;
  invoiceId: string;
  supplierId: string;
  reason: string;
}): Promise<{ ok: true } | { ok: false; error: "invalid" | "already_cancelled" | "db" }> {
  await assertActionPermission("proveedores_ver");
  const paymentId = input.paymentId.trim();
  const invoiceId = input.invoiceId.trim();
  const supplierId = input.supplierId.trim();
  const reason = input.reason.trim();
  if (!paymentId || !invoiceId || !supplierId || reason.length < 8) {
    return { ok: false, error: "invalid" };
  }

  const supabase = await createSupabaseServerClient();
  const { data: pay } = await supabase
    .from("supplier_invoice_payments")
    .select("id,is_cancelled")
    .eq("id", paymentId)
    .eq("invoice_id", invoiceId)
    .maybeSingle();
  if (!pay) return { ok: false, error: "invalid" };
  if (pay.is_cancelled) return { ok: false, error: "already_cancelled" };

  const { data: cancelled, error } = await supabase
    .from("supplier_invoice_payments")
    .update({
      is_cancelled: true,
      cancelled_at: new Date().toISOString(),
      cancellation_reason: reason,
    })
    .eq("id", paymentId)
    .eq("is_cancelled", false)
    .select("id");
  // Sin permiso de UPDATE la base no da error: simplemente no toca la fila.
  if (error || !cancelled?.length) {
    console.error("cancelSupplierInvoicePaymentAction", error?.message ?? "0 filas");
    return { ok: false, error: "db" };
  }

  const { error: expenseErr } = await supabase
    .from("store_expenses")
    .update({
      is_cancelled: true,
      cancelled_at: new Date().toISOString(),
      cancellation_reason: reason,
    })
    .eq("supplier_invoice_payment_id", paymentId)
    .eq("is_cancelled", false);
  if (expenseErr) console.error("cancelSupplierInvoicePaymentAction expense", expenseErr);

  revalidateSupplierPaths(supplierId, invoiceId);
  return { ok: true };
}

export async function cancelSupplierInvoiceAction(
  invoiceId: string,
  supplierId: string,
): Promise<{ ok: boolean }> {
  await assertActionPermission("proveedores_ver");
  const supabase = await createSupabaseServerClient();
  if (!invoiceId || !supplierId) return { ok: false };

  const { data: cancelled, error } = await supabase
    .from("supplier_invoices")
    .update({ is_cancelled: true })
    .eq("id", invoiceId)
    .eq("supplier_id", supplierId)
    .eq("is_cancelled", false)
    .select("id");
  if (error || !cancelled?.length) return { ok: false };

  const { data: pays } = await supabase
    .from("supplier_invoice_payments")
    .select("id")
    .eq("invoice_id", invoiceId);
  const paymentIds = (pays ?? []).map((p) => String(p.id)).filter(Boolean);
  if (paymentIds.length > 0) {
    const { error: cancelExpErr } = await supabase
      .from("store_expenses")
      .update({
        is_cancelled: true,
        cancelled_at: new Date().toISOString(),
        cancellation_reason: "Factura de proveedor anulada",
      })
      .in("supplier_invoice_payment_id", paymentIds)
      .eq("is_cancelled", false);
    if (cancelExpErr) {
      console.error("cancelSupplierInvoiceAction expenses", cancelExpErr);
    }
  }

  revalidateSupplierPaths(supplierId, invoiceId);
  return { ok: true };
}

export async function uploadSupplierInvoiceAttachmentAction(formData: FormData) {
  await assertActionPermission("proveedores_ver");
  const supabase = await createSupabaseServerClient();
  const invoiceId = String(formData.get("invoice_id") ?? "").trim();
  const supplierId = String(formData.get("supplier_id") ?? "").trim();
  const file = formData.get("file");
  if (!invoiceId || !supplierId || !(file instanceof File) || file.size <= 0) {
    redirect(`/admin/proveedores/${supplierId}/facturas/${invoiceId}?error=archivo`);
  }

  const { data: inv } = await supabase
    .from("supplier_invoices")
    .select("id,is_cancelled")
    .eq("id", invoiceId)
    .eq("supplier_id", supplierId)
    .maybeSingle();
  if (!inv || inv.is_cancelled) {
    redirect(`/admin/proveedores/${supplierId}/facturas/${invoiceId}?error=archivo`);
  }

  const { count } = await supabase
    .from("supplier_invoice_attachments")
    .select("id", { count: "exact", head: true })
    .eq("invoice_id", invoiceId);
  if ((count ?? 0) >= 5) {
    redirect(`/admin/proveedores/${supplierId}/facturas/${invoiceId}?error=limite`);
  }

  const safeName = file.name.replace(/[^\w.\-]+/g, "_").slice(0, 120) || "archivo";
  const storageKey = `${invoiceId}/${Date.now()}-${safeName}`;

  const buf = Buffer.from(await file.arrayBuffer());
  const { error: upErr } = await supabase.storage
    .from("supplier-invoice-files")
    .upload(storageKey, buf, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });

  if (upErr) redirect(`/admin/proveedores/${supplierId}/facturas/${invoiceId}?error=subida`);

  const storagePath = `supplier-invoice-files/${storageKey}`;
  const { error: insErr } = await supabase.from("supplier_invoice_attachments").insert({
    invoice_id: invoiceId,
    storage_path: storagePath,
    file_name: file.name.slice(0, 200),
    sort_order: count ?? 0,
  });

  if (insErr) {
    await supabase.storage.from("supplier-invoice-files").remove([storageKey]);
    redirect(`/admin/proveedores/${supplierId}/facturas/${invoiceId}?error=db`);
  }

  revalidateSupplierPaths(supplierId, invoiceId);
  redirect(`/admin/proveedores/${supplierId}/facturas/${invoiceId}`);
}

export async function deleteSupplierInvoiceAttachmentAction(formData: FormData) {
  await assertActionPermission("proveedores_ver");
  const supabase = await createSupabaseServerClient();
  const attachmentId = String(formData.get("attachment_id") ?? "").trim();
  const invoiceId = String(formData.get("invoice_id") ?? "").trim();
  const supplierId = String(formData.get("supplier_id") ?? "").trim();
  const storagePath = String(formData.get("storage_path") ?? "").trim();
  if (!attachmentId || !invoiceId || !supplierId || !storagePath) return;

  const { data: row } = await supabase
    .from("supplier_invoice_attachments")
    .select("id")
    .eq("id", attachmentId)
    .eq("invoice_id", invoiceId)
    .maybeSingle();
  if (!row) return;

  const key = storagePath.replace(/^supplier-invoice-files\//, "");
  await supabase.storage.from("supplier-invoice-files").remove([key]);
  await supabase.from("supplier_invoice_attachments").delete().eq("id", attachmentId);
  revalidateSupplierPaths(supplierId, invoiceId);
  redirect(`/admin/proveedores/${supplierId}/facturas/${invoiceId}`);
}

/**
 * Suma al inventario lo que llegó de una orden. La línea se marca antes que el stock,
 * y solo si nadie la cambió: así dos toques seguidos no suman dos veces.
 */
export async function receiveSupplierOrderStockAction(
  _prev: SupplierFormState & { saved: number },
  formData: FormData,
): Promise<SupplierFormState & { saved: number }> {
  const fail = (error: string) => ({ error, saved: _prev.saved });
  const notSaved = "No se pudo sumar al inventario. Actualiza la página y revisa lo que quedó.";
  await assertActionPermission("proveedores_ver");
  const supabase = await createSupabaseServerClient();
  const invoiceId = String(formData.get("invoice_id") ?? "").trim();
  const supplierId = String(formData.get("supplier_id") ?? "").trim();
  if (!invoiceId || !supplierId) return fail(notSaved);

  const { data: inv } = await supabase
    .from("supplier_invoices")
    .select("id,is_cancelled")
    .eq("id", invoiceId)
    .eq("supplier_id", supplierId)
    .maybeSingle();
  if (!inv || inv.is_cancelled) return fail("Esta orden está anulada.");

  const { data: lineRows, error: lineErr } = await supabase
    .from("supplier_invoice_lines")
    .select("id,product_id,quantity,received_quantity")
    .eq("invoice_id", invoiceId);
  if (lineErr || !lineRows) return fail(notSaved);

  // «Ya está en el inventario»: se marca como recibida sin sumar nada.
  const onlyMark = String(formData.get("only_mark") ?? "") === "1";
  const int = (value: unknown) => Math.max(0, Math.floor(Number(value) || 0));
  let added = 0;
  let missing = 0;
  for (const row of lineRows) {
    const already = int(row.received_quantity);
    const remaining = Math.max(0, int(row.quantity) - already);
    const add = onlyMark
      ? remaining
      : Math.min(int(formData.get(`receive_${row.id}`)), remaining);
    missing += remaining - add;
    if (add <= 0) continue;

    const { data: marked, error } = await supabase
      .from("supplier_invoice_lines")
      .update({ received_quantity: already + add })
      .eq("id", row.id)
      .eq("received_quantity", already)
      .select("id");
    if (error || !marked?.length) return fail(notSaved);

    if (row.product_id && !onlyMark) {
      const { error: stockErr } = await supabase.rpc("adjust_product_stock_add", {
        p_product_id: row.product_id,
        p_location: "local",
        p_qty: add,
      });
      if (stockErr) {
        console.error("receiveSupplierOrderStockAction", stockErr.message);
        await supabase
          .from("supplier_invoice_lines")
          .update({ received_quantity: already })
          .eq("id", row.id);
        revalidateSupplierPaths(supplierId, invoiceId);
        return fail(notSaved);
      }
    }
    added += add;
  }
  if (added === 0 && !onlyMark) return fail("Escribe cuántas unidades llegaron.");

  await supabase
    .from("supplier_invoices")
    .update({ receipt_status: missing === 0 ? "received" : "receiving" })
    .eq("id", invoiceId);

  revalidateSupplierPaths(supplierId, invoiceId);
  revalidatePath("/admin/products");
  return { error: null, saved: _prev.saved + 1 };
}
