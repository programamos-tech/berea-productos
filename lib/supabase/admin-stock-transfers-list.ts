import type { SupabaseClient } from "@supabase/supabase-js";
import { stockTransferCode, type StockTransferStatus } from "@/lib/stock-transfers";

export const STOCK_TRANSFERS_PAGE_SIZE = 20;

const LIST_SELECT =
  "id,from_branch_id,to_branch_id,from_branch_name,to_branch_name,status,sent_at,stock_transfer_items(quantity,received_quantity)";

const SCAN_CHUNK = 1000;
const SCAN_MAX = 20_000;

type StockTransferListRow = {
  id: string;
  from_branch_id: string;
  to_branch_id: string;
  from_branch_name: string;
  to_branch_name: string;
  status: string;
  sent_at: string;
  stock_transfer_items:
    | { quantity: number; received_quantity: number | null }[]
    | null;
};

type Result = {
  rows: StockTransferListRow[];
  total: number;
  error: { message: string } | null;
};

function searchable(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/** Una página de traslados, del más reciente al más antiguo. */
export async function fetchStockTransfersPage(
  supabase: SupabaseClient,
  opts: { q: string; status: StockTransferStatus | null; page: number },
): Promise<Result> {
  const from = (opts.page - 1) * STOCK_TRANSFERS_PAGE_SIZE;
  const fail = (error: { message: string }): Result => ({
    rows: [],
    total: 0,
    error,
  });

  const needle = searchable(opts.q.trim());
  if (!needle) {
    let countQuery = supabase
      .from("stock_transfers")
      .select("id", { count: "exact", head: true });
    let pageQuery = supabase
      .from("stock_transfers")
      .select(LIST_SELECT)
      .order("sent_at", { ascending: false })
      .order("id")
      .range(from, from + STOCK_TRANSFERS_PAGE_SIZE - 1);
    if (opts.status) {
      countQuery = countQuery.eq("status", opts.status);
      pageQuery = pageQuery.eq("status", opts.status);
    }
    const [counted, listed] = await Promise.all([countQuery, pageQuery]);
    const error = counted.error ?? listed.error;
    if (error) return fail(error);
    return {
      rows: (listed.data ?? []) as StockTransferListRow[],
      total: counted.count ?? 0,
      error: null,
    };
  }

  // El código sale del id y la fecha, no está en la base: se busca en una lista
  // ligera de todos los traslados y luego se trae completa solo la página.
  const ids: string[] = [];
  for (let offset = 0; offset < SCAN_MAX; offset += SCAN_CHUNK) {
    let query = supabase
      .from("stock_transfers")
      .select("id,sent_at,from_branch_name,to_branch_name")
      .order("sent_at", { ascending: false })
      .order("id")
      .range(offset, offset + SCAN_CHUNK - 1);
    if (opts.status) query = query.eq("status", opts.status);
    const { data, error } = await query;
    if (error) return fail(error);
    for (const row of data ?? []) {
      const text = [
        stockTransferCode(String(row.id), String(row.sent_at)),
        row.from_branch_name,
        row.to_branch_name,
        row.id,
      ].join(" ");
      if (searchable(text).includes(needle)) ids.push(String(row.id));
    }
    if ((data ?? []).length < SCAN_CHUNK) break;
  }

  const pageIds = ids.slice(from, from + STOCK_TRANSFERS_PAGE_SIZE);
  if (pageIds.length === 0) return { rows: [], total: ids.length, error: null };
  const { data, error } = await supabase
    .from("stock_transfers")
    .select(LIST_SELECT)
    .in("id", pageIds)
    .order("sent_at", { ascending: false })
    .order("id");
  if (error) return fail(error);
  return {
    rows: (data ?? []) as StockTransferListRow[],
    total: ids.length,
    error: null,
  };
}
