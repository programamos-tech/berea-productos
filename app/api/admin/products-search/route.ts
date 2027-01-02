import { NextResponse } from "next/server";
import { adminProductsNameReferenceOrIlikeFilter } from "@/lib/admin-product-search-filter";
import { requireAdminApiSession } from "@/lib/admin-api";
import {
  fetchBranchInventoryMap,
  fetchCurrentBranchInventoryMap,
} from "@/lib/branch-inventory";
import { isBranchId } from "@/lib/branch-context";

function sanitizeIlikeQuery(q: string) {
  return q.replace(/[%_\\,]/g, "").slice(0, 80);
}

export async function GET(request: Request) {
  const gate = await requireAdminApiSession();
  if (!gate.ok) return gate.response;

  const { searchParams } = new URL(request.url);
  const raw = searchParams.get("q")?.trim() ?? "";
  if (raw.length < 1) {
    return NextResponse.json({ products: [] });
  }

  const q = sanitizeIlikeQuery(raw);
  if (q.length < 1) {
    return NextResponse.json({ products: [] });
  }

  const { supabase } = gate;
  const orFilter = adminProductsNameReferenceOrIlikeFilter(q);

  const { data, error } = await supabase
    .from("products")
    .select(
      "id,name,reference,price_cents,cost_cents,stock_quantity,stock_local,has_vat,vat_percent,is_published",
    )
    .or(orFilter)
    .order("name")
    .limit(24);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const rows = data ?? [];
  const ids = rows.map((row) => String(row.id));
  const branchId = searchParams.get("branch")?.trim() ?? "";
  const inventory = isBranchId(branchId)
    ? await fetchBranchInventoryMap(supabase, branchId, ids)
    : await fetchCurrentBranchInventoryMap(supabase, ids);
  return NextResponse.json({
    products: rows.map((row) => ({
      id: row.id,
      name: row.name,
      reference: row.reference,
      price_cents: row.price_cents,
      cost_cents: row.cost_cents,
      has_vat: row.has_vat,
      vat_percent: row.vat_percent,
      is_published: row.is_published,
      stock_local: inventory.get(String(row.id)) ?? 0,
      stock_quantity: inventory.get(String(row.id)) ?? 0,
    })),
  });
}
