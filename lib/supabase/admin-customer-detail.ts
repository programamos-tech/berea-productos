import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchOrderItemsInChunks } from "@/lib/admin-fetch-orders-for-report";

export type CustomerAddressRow = {
  id: string;
  label: string;
  address_line: string;
  reference: string;
  sort_order: number;
};

export type AdminCustomerOrderRow = {
  id: string;
  total_cents: number;
  created_at: string | null;
  status: string;
  wompi_reference?: string | null;
  checkout_payment_method?: string | null;
  shipping_address?: string | null;
  /** Cantidad de líneas en `order_items` (si se cargó). */
  line_count?: number;
};

export type TopProductRow = {
  name: string;
  quantity: number;
  totalCents: number;
};

/** Compras pagadas de toda la historia, sumadas en la base. */
export type AdminCustomerStats = {
  purchases: number;
  totalSpent: number;
  lastPurchaseAt: string | null;
  deliveryCount: number;
  /** Solo los días con compras, del más viejo al más reciente. */
  days: { dayKey: string; totalCents: number; orderCount: number }[];
  topProducts: TopProductRow[];
};

export type AdminCustomerDetail = {
  customer: {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    document_id: string | null;
    document_type: "cc" | "nit";
    requires_electronic_invoice: boolean;
    shipping_address: string | null;
    shipping_city: string | null;
    shipping_postal_code: string | null;
    notes: string | null;
    source: string;
    created_at: string;
    birth_date: string | null;
    customer_kind: string;
    wholesale_discount_percent: number;
    storefront_access_code: string | null;
    branch_id: string | null;
  };
  addresses: CustomerAddressRow[];
  stats: AdminCustomerStats;
  /** Últimos pedidos del cliente (cualquier estado), más recientes primero. */
  customerOrders: AdminCustomerOrderRow[];
  /** Sin columna `customer_id` en pedidos: matcheamos por email. */
  matchedOrdersByEmailFallback: boolean;
};

function looksLikeMissingCustomerIdColumn(message: string): boolean {
  const m = message.toLowerCase();
  return /customer_id/i.test(m) && (m.includes("does not exist") || /column/i.test(m));
}

const RECENT_ORDERS = 40;

const ORDER_SEL_WITH_CID =
  "id,total_cents,created_at,status,customer_id,customer_email,wompi_reference,checkout_payment_method,shipping_address";
const ORDER_SEL_NO_CID =
  "id,total_cents,created_at,status,customer_email,wompi_reference,checkout_payment_method,shipping_address";

/**
 * Pedidos del cliente: por `customer_id` y/o por email (misma lógica que el listado).
 */
async function fetchOrdersForCustomer(
  supabase: SupabaseClient,
  customerId: string,
  emailNormalized: string | null,
): Promise<{ orders: AdminCustomerOrderRow[]; byEmailFallback: boolean }> {
  const merged = new Map<string, AdminCustomerOrderRow>();
  let usedEmailOnly = false;

  const runById = await supabase
    .from("orders")
    .select(ORDER_SEL_WITH_CID)
    .eq("customer_id", customerId)
    .order("created_at", { ascending: false })
    .limit(RECENT_ORDERS);

  if (!runById.error && runById.data) {
    for (const row of runById.data as unknown as AdminCustomerOrderRow[]) {
      merged.set(row.id, row);
    }
  }

  if (emailNormalized) {
    const sel =
      runById.error && looksLikeMissingCustomerIdColumn(runById.error.message ?? "")
        ? ORDER_SEL_NO_CID
        : ORDER_SEL_WITH_CID;

    const runByEmail = await supabase
      .from("orders")
      .select(sel)
      .eq("customer_email", emailNormalized)
      .order("created_at", { ascending: false })
      .limit(RECENT_ORDERS);

    if (!runByEmail.error && runByEmail.data) {
      usedEmailOnly =
        Boolean(runById.error && looksLikeMissingCustomerIdColumn(runById.error.message ?? ""));
      for (const row of runByEmail.data as unknown as AdminCustomerOrderRow[]) {
        const r = row as AdminCustomerOrderRow & { customer_id?: string | null };
        if (merged.has(r.id)) continue;
        const cid = r.customer_id ?? null;
        if (cid != null && cid !== customerId) continue;
        merged.set(r.id, {
          id: r.id,
          total_cents: r.total_cents,
          created_at: r.created_at,
          status: r.status,
          wompi_reference:
            "wompi_reference" in r
              ? (r as { wompi_reference?: string | null }).wompi_reference ?? null
              : null,
          checkout_payment_method:
            "checkout_payment_method" in r
              ? (r as { checkout_payment_method?: string | null }).checkout_payment_method ??
                null
              : null,
          shipping_address:
            "shipping_address" in r
              ? (r as { shipping_address?: string | null }).shipping_address ?? null
              : null,
        });
      }
    }
  }

  const orders = [...merged.values()].sort((a, b) => {
    const ta = new Date(a.created_at ?? 0).getTime();
    const tb = new Date(b.created_at ?? 0).getTime();
    return tb - ta;
  });

  return { orders: orders.slice(0, RECENT_ORDERS), byEmailFallback: usedEmailOnly };
}

export async function fetchAdminCustomerDetail(
  supabase: SupabaseClient,
  customerId: string,
): Promise<{ detail: AdminCustomerDetail | null; error: { message: string } | null }> {
  const { data: raw, error: cErr } = await supabase
    .from("customers")
    .select(
      "id,name,email,phone,document_id,document_type,requires_electronic_invoice,shipping_address,shipping_city,shipping_postal_code,notes,source,created_at,birth_date,customer_kind,wholesale_discount_percent,storefront_access_code,branch_id",
    )
    .eq("id", customerId)
    .maybeSingle();

  if (cErr) {
    return { detail: null, error: cErr };
  }

  if (!raw) {
    return { detail: null, error: null };
  }

  const customer = {
    ...(raw as Omit<
      AdminCustomerDetail["customer"],
      | "birth_date"
      | "document_type"
      | "requires_electronic_invoice"
      | "customer_kind"
      | "wholesale_discount_percent"
      | "storefront_access_code"
      | "branch_id"
    >),
    birth_date:
      (raw as { birth_date?: string | null }).birth_date != null
        ? String((raw as { birth_date?: string | null }).birth_date)
        : null,
    document_type:
      (raw as { document_type?: string | null }).document_type === "nit"
        ? ("nit" as const)
        : ("cc" as const),
    requires_electronic_invoice: Boolean(
      (raw as { requires_electronic_invoice?: boolean | null })
        .requires_electronic_invoice,
    ),
    customer_kind: String(
      (raw as { customer_kind?: string | null }).customer_kind ?? "retail",
    ),
    wholesale_discount_percent: Math.max(
      0,
      Math.min(
        100,
        Math.floor(
          Number((raw as { wholesale_discount_percent?: number | null }).wholesale_discount_percent ?? 0),
        ),
      ),
    ),
    storefront_access_code:
      (raw as { storefront_access_code?: string | null }).storefront_access_code?.trim() ||
      null,
    branch_id:
      (raw as { branch_id?: string | null }).branch_id != null
        ? String((raw as { branch_id?: string | null }).branch_id)
        : null,
  };
  const emailNormalized = customer.email?.trim().toLowerCase() ?? null;

  const addrRes = await supabase
    .from("customer_addresses")
    .select("id,label,address_line,reference,sort_order")
    .eq("customer_id", customerId)
    .order("sort_order", { ascending: true });

  const addresses =
    addrRes.error || !addrRes.data ? ([] as CustomerAddressRow[]) : (addrRes.data as CustomerAddressRow[]);

  const [{ orders: allOrders, byEmailFallback }, statsRes] = await Promise.all([
    fetchOrdersForCustomer(supabase, customerId, emailNormalized),
    // Sumar los pedidos aquí se cortaba en los últimos 500.
    supabase.rpc("admin_customer_detail_stats", { p_customer_id: customerId }),
  ]);
  if (statsRes.error) return { detail: null, error: statsRes.error };

  const lineCountByOrder = new Map<string, number>();
  const { rows: itemRows } = await fetchOrderItemsInChunks(
    supabase,
    allOrders.filter((o) => o.status === "paid").map((o) => o.id),
    "order_id",
  );
  for (const row of itemRows) {
    const orderId = String(row.order_id);
    lineCountByOrder.set(orderId, (lineCountByOrder.get(orderId) ?? 0) + 1);
  }

  const withLineCounts = (orders: AdminCustomerOrderRow[]) =>
    orders.map((o) => ({
      ...o,
      line_count: lineCountByOrder.get(o.id),
    }));

  return {
    detail: {
      customer,
      addresses,
      stats: statsRes.data as AdminCustomerStats,
      customerOrders: withLineCounts(allOrders),
      matchedOrdersByEmailFallback: byEmailFallback,
    },
    error: null,
  };
}
