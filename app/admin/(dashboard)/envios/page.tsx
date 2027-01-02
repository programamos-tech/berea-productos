import { AdminBackLink } from "@/components/admin/AdminBackLink";
import Link from "next/link";
import { StoreShippingMunicipalitiesTable } from "@/components/admin/StoreShippingForms";
import type { StoreShippingMunicipalityRow } from "@/lib/store-shipping";
import { storeShippingAdminErrorMessage } from "@/lib/store-shipping";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminEnviosPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const errCode = typeof sp.envios_error === "string" ? sp.envios_error : undefined;
  const errMsg = storeShippingAdminErrorMessage(errCode);

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("store_shipping_municipalities")
    .select(
      "id, name, department, rate_cents, is_enabled, sort_order, created_at, updated_at",
    )
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  const rows = (data ?? []) as StoreShippingMunicipalityRow[];

  return (
    <div className="w-full min-w-0 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <AdminBackLink href="/admin">Reportes</AdminBackLink>
          <h1 className="text-[22px] font-medium leading-tight tracking-[-0.01em] text-zinc-900 sm:text-[28px] dark:text-zinc-100">
            Envíos por municipio
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
            Configura el precio de envío de cada municipio. En la tienda el cliente elige su
            ciudad y ve el costo. Si no aparece, lo invitamos a escribir por WhatsApp.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/envios/nuevo"
            className="inline-flex items-center justify-center rounded-lg border border-[var(--admin-coral)] bg-[var(--admin-coral)] px-4 text-[15px] font-medium text-white transition hover:bg-[var(--admin-coral-hover)] hover:border-[var(--admin-coral-hover)] h-11"
          >
            + Nuevo municipio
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

      <StoreShippingMunicipalitiesTable rows={rows} />
    </div>
  );
}
