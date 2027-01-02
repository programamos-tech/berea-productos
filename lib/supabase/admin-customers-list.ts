import type { SupabaseClient } from "@supabase/supabase-js";

export type AdminCustomerListRow = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  documentId: string | null;
  source: string;
  customerKind: string;
  wholesaleDiscountPercent: number;
  addressLine: string | null;
  cityLine: string | null;
  purchases: number;
  totalSpent: number;
  lastPurchaseAt: string | null;
  lastOrderId: string | null;
};

type StatBucket = {
  purchases: number;
  totalSpent: number;
  lastPurchaseAt: string;
  lastOrderId: string;
};

const CUSTOMER_SELECT =
  "id,name,email,phone,document_id,shipping_address,shipping_city,shipping_postal_code,source,customer_kind,wholesale_discount_percent";

function sanitizeIlikeQuery(q: string): string {
  return q.replace(/[%_\\,]/g, "").trim().slice(0, 80);
}

function linesFromCustomerRow(r: {
  shipping_address: string | null;
  shipping_city: string | null;
  shipping_postal_code: string | null;
}): { addressLine: string | null; cityLine: string | null } {
  const addr = String(r.shipping_address ?? "").trim();
  const city = String(r.shipping_city ?? "").trim();
  const postal = String(r.shipping_postal_code ?? "").trim();
  const cityLine =
    [city, postal].filter(Boolean).join(city && postal ? " · " : "") || null;
  return {
    addressLine: addr || null,
    cityLine,
  };
}

function mapCustomerRow(
  raw: Record<string, unknown>,
  statsById: Map<string, StatBucket>,
): AdminCustomerListRow {
  const r = raw as {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    document_id: string | null;
    shipping_address: string | null;
    shipping_city: string | null;
    shipping_postal_code: string | null;
    source: string;
    customer_kind?: string | null;
    wholesale_discount_percent?: number | null;
  };

  const st = statsById.get(r.id);

  const { addressLine, cityLine } = linesFromCustomerRow(r);

  return {
    id: r.id,
    name: r.name,
    email: r.email,
    phone: r.phone?.trim() || "—",
    documentId: r.document_id,
    source: r.source,
    customerKind: String(r.customer_kind ?? "retail"),
    wholesaleDiscountPercent: Math.max(
      0,
      Math.min(100, Math.floor(Number(r.wholesale_discount_percent ?? 0))),
    ),
    addressLine,
    cityLine,
    purchases: st?.purchases ?? 0,
    totalSpent: st?.totalSpent ?? 0,
    lastPurchaseAt: st?.lastPurchaseAt ?? null,
    lastOrderId: st?.lastOrderId ?? null,
  };
}

/**
 * Compras pagadas de cada cliente, sumadas en la base: traer los pedidos se corta
 * en 1.000 filas y deja mal a los clientes que pasan de ahí («Cliente Final»).
 */
async function fetchOrderStatsForCustomers(
  supabase: SupabaseClient,
  customerIds: string[],
): Promise<{
  stats: Map<string, StatBucket>;
  error: { message: string } | null;
}> {
  const stats = new Map<string, StatBucket>();
  const chunkSize = 500;
  const chunks: string[][] = [];
  for (let i = 0; i < customerIds.length; i += chunkSize) {
    chunks.push(customerIds.slice(i, i + chunkSize));
  }
  const results = await Promise.all(
    chunks.map((ids) =>
      supabase.rpc("admin_customer_order_stats", { p_customer_ids: ids }),
    ),
  );
  for (const { data, error } of results) {
    if (error) return { stats, error };
    for (const row of (data ?? []) as (StatBucket & { customerId: string })[]) {
      stats.set(row.customerId, row);
    }
  }
  return { stats, error: null };
}

export type FetchAdminCustomersPageOpts = {
  q?: string;
  /** `retail` = minorista / final; `wholesale` = mayorista. */
  kind?: "all" | "retail" | "wholesale";
  /** Filtro por última compra pagada (90 días = activo). */
  activity?: "all" | "active" | "inactive" | "never";
  page: number;
  pageSize: number;
};

const ACTIVE_PURCHASE_MS = 90 * 24 * 60 * 60 * 1000;

function matchesActivity(
  row: Pick<AdminCustomerListRow, "purchases" | "lastPurchaseAt">,
  activity: "all" | "active" | "inactive" | "never",
  nowMs: number,
): boolean {
  if (activity === "all") return true;
  if (activity === "never") return row.purchases <= 0;
  if (row.purchases <= 0 || !row.lastPurchaseAt) return false;
  const lastMs = new Date(row.lastPurchaseAt).getTime();
  if (!Number.isFinite(lastMs)) return false;
  const isRecent = nowMs - lastMs <= ACTIVE_PURCHASE_MS;
  if (activity === "active") return isRecent;
  return !isRecent;
}

export type FetchAdminCustomersPageResult = {
  rows: AdminCustomerListRow[];
  total: number;
  error: { message: string } | null;
  withoutShippingFields: boolean;
};

function applyCustomerFilters(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  query: any,
  kind: "all" | "retail" | "wholesale",
  q: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): any {
  let next = query;
  if (kind === "wholesale") {
    next = next.eq("customer_kind", "wholesale");
  } else if (kind === "retail") {
    next = next.or("customer_kind.eq.retail,customer_kind.is.null");
  }
  if (q) {
    const pattern = `%${q}%`;
    next = next.or(
      [
        `name.ilike.${pattern}`,
        `email.ilike.${pattern}`,
        `phone.ilike.${pattern}`,
        `document_id.ilike.${pattern}`,
        `shipping_address.ilike.${pattern}`,
        `shipping_city.ilike.${pattern}`,
      ].join(","),
    );
  }
  return next;
}

/**
 * Listado admin paginado.
 * - Sin filtro de actividad: paginación real en DB + stats solo de la página.
 * - Con filtro de actividad: escaneo ligero (id/email) + stats, luego página.
 */
export async function fetchAdminCustomersPage(
  supabase: SupabaseClient,
  opts: FetchAdminCustomersPageOpts,
): Promise<FetchAdminCustomersPageResult> {
  const qRaw = opts.q?.trim() ?? "";
  const q = qRaw ? sanitizeIlikeQuery(qRaw) : "";
  const kind =
    opts.kind === "wholesale" || opts.kind === "retail" ? opts.kind : "all";
  const activity =
    opts.activity === "active" ||
    opts.activity === "inactive" ||
    opts.activity === "never"
      ? opts.activity
      : "all";
  const safePage = Math.max(1, Math.floor(opts.page));
  const safeSize = Math.min(100, Math.max(1, Math.floor(opts.pageSize)));
  const from = (safePage - 1) * safeSize;
  const nowMs = Date.now();

  if (activity === "all") {
    let query = supabase
      .from("customers")
      .select(CUSTOMER_SELECT, { count: "estimated" })
      .order("name", { ascending: true })
      .range(from, from + safeSize - 1);

    query = applyCustomerFilters(query, kind, q);

    const { data: customerRows, error: cErr, count } = await query;

    if (cErr) {
      return {
        rows: [],
        total: 0,
        error: cErr,
        withoutShippingFields: false,
      };
    }

    const rawRows = (customerRows ?? []) as Record<string, unknown>[];
    const { stats, error: statsError } = await fetchOrderStatsForCustomers(
      supabase,
      rawRows.map((r) => String((r as { id: string }).id)),
    );
    if (statsError) {
      return {
        rows: [],
        total: 0,
        error: statsError,
        withoutShippingFields: false,
      };
    }

    const rows = rawRows.map((raw) => mapCustomerRow(raw, stats));

    return {
      rows,
      total: count ?? rows.length,
      error: null,
      withoutShippingFields: false,
    };
  }

  // Filtro por actividad: necesita stats antes de paginar.
  const ids: string[] = [];
  const fetchChunk = 1000;
  let offset = 0;

  for (;;) {
    let query = supabase
      .from("customers")
      .select("id")
      .order("name", { ascending: true })
      .range(offset, offset + fetchChunk - 1);

    query = applyCustomerFilters(query, kind, q);

    const { data: customerRows, error: cErr } = await query;

    if (cErr) {
      return {
        rows: [],
        total: 0,
        error: cErr,
        withoutShippingFields: false,
      };
    }

    const batch = (customerRows ?? []) as { id: string }[];
    ids.push(...batch.map((r) => String(r.id)));
    if (batch.length < fetchChunk) break;
    offset += fetchChunk;
    if (offset >= 20_000) break;
  }

  const { stats, error: statsError } = await fetchOrderStatsForCustomers(
    supabase,
    ids,
  );
  if (statsError) {
    return {
      rows: [],
      total: 0,
      error: statsError,
      withoutShippingFields: false,
    };
  }

  const matching = ids
    .map((id) => {
      const st = stats.get(id);
      return {
        id,
        purchases: st?.purchases ?? 0,
        totalSpent: st?.totalSpent ?? 0,
        lastPurchaseAt: st?.lastPurchaseAt ?? null,
      };
    })
    .filter((row) => matchesActivity(row, activity, nowMs))
    .sort((a, b) => {
      if (b.purchases !== a.purchases) return b.purchases - a.purchases;
      if (b.totalSpent !== a.totalSpent) return b.totalSpent - a.totalSpent;
      return 0;
    });

  const total = matching.length;
  const pageIds = matching.slice(from, from + safeSize).map((r) => r.id);

  if (pageIds.length === 0) {
    return {
      rows: [],
      total,
      error: null,
      withoutShippingFields: false,
    };
  }

  const { data: fullRows, error: fullErr } = await supabase
    .from("customers")
    .select(CUSTOMER_SELECT)
    .in("id", pageIds);

  if (fullErr) {
    return {
      rows: [],
      total: 0,
      error: fullErr,
      withoutShippingFields: false,
    };
  }

  const byId = new Map(
    ((fullRows ?? []) as Record<string, unknown>[]).map((raw) => [
      String((raw as { id: string }).id),
      mapCustomerRow(raw, stats),
    ]),
  );

  const rows = pageIds
    .map((id) => byId.get(id))
    .filter((r): r is AdminCustomerListRow => Boolean(r));

  return {
    rows,
    total,
    error: null,
    withoutShippingFields: false,
  };
}
