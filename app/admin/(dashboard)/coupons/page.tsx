import { AdminBackLink } from "@/components/admin/AdminBackLink";
import Link from "next/link";
import { StoreCouponsTable } from "@/components/admin/StoreCouponsTable";
import type { StoreCouponRow } from "@/lib/store-coupons";
import { storeCouponAdminErrorMessage } from "@/lib/store-coupons";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminCouponsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const couponError =
    typeof sp.coupon_error === "string" ? sp.coupon_error : undefined;
  const errMsg = storeCouponAdminErrorMessage(couponError);

  const supabase = await createSupabaseServerClient();
  const { data: coupons } = await supabase
    .from("store_coupons")
    .select(
      "id, internal_label, banner_message, code, discount_percent, is_enabled, show_in_banner, sort_order, starts_at, ends_at, created_at, updated_at",
    )
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  const rows = (coupons ?? []) as StoreCouponRow[];
  const couponIds = rows.map((r) => r.id);
  const restrictedCountById = new Map<string, number>();
  if (couponIds.length > 0) {
    const { data: linkRows } = await supabase
      .from("store_coupon_products")
      .select("coupon_id")
      .in("coupon_id", couponIds);
    for (const lr of linkRows ?? []) {
      const cid = String(lr.coupon_id);
      restrictedCountById.set(cid, (restrictedCountById.get(cid) ?? 0) + 1);
    }
  }

  return (
    <div className="w-full min-w-0 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <AdminBackLink href="/admin">Reportes</AdminBackLink>
          <h1 className="text-[22px] font-medium leading-tight tracking-[-0.01em] text-zinc-900 sm:text-[28px] dark:text-zinc-100">
            Cupones y franja promocional
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
            El cupón con menor orden y vigencia activa aparece arriba en la tienda si está marcado
            para franja. El mismo código aplica el porcentaje configurado en el checkout.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/coupons/nuevo"
            className="inline-flex items-center justify-center rounded-lg border border-[var(--admin-coral)] bg-[var(--admin-coral)] px-4 text-[15px] font-medium text-white transition hover:bg-[var(--admin-coral-hover)] hover:border-[var(--admin-coral-hover)] h-11"
          >
            + Nuevo cupón
          </Link>
        </div>
      </div>

      {errMsg ? (
        <p
          className="text-[15px] text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)]"
          role="alert"
        >
          {errMsg}
        </p>
      ) : null}

      <StoreCouponsTable
        rows={rows}
        restrictedProductCountById={restrictedCountById}
      />
    </div>
  );
}
