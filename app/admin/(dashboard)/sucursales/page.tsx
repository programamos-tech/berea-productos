import { StatusDot } from "@/components/admin/StatusDot";
import Link from "next/link";
import Image from "next/image";
import { switchBranchAction } from "@/app/actions/admin/branches";
import { loadAdminPermissions } from "@/lib/load-admin-permissions";
import { formatCop } from "@/lib/money";
import {
  shouldUnoptimizeStorageImageUrl,
  storagePublicObjectUrl,
} from "@/lib/storage-public-url";
import { requestStorefrontOrigin } from "@/lib/request-storefront-origin";
import {
  storefrontPathForBranch,
  storefrontUrlForBranch,
  storefrontUrlLabel,
} from "@/lib/storefront-branch-url";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminModuleHeader } from "@/components/admin/AdminModuleHeader";
import {
  adminToolbarBtnBaseClass,
  adminToolbarBtnIdleClass,
} from "@/lib/admin-ui";

export const dynamic = "force-dynamic";

type BranchSalesTotalRow = {
  branch_id: string;
  paid_orders: number | string | null;
  total_sales_cents: number | string | null;
};

export default async function BranchesPage() {
  const perm = await loadAdminPermissions();
  const supabase = await createSupabaseServerClient();
  const [{ data: branches }, { data: salesTotals }] = await Promise.all([
    supabase
      .from("branches")
      .select("id,name,code,logo_path,is_default,is_active,created_at")
      .eq("tenant_id", perm?.tenantId ?? "")
      .order("is_default", { ascending: false })
      .order("name"),
    supabase.rpc("admin_branch_sales_totals"),
  ]);
  const totalsByBranch = new Map<
    string,
    { paidOrders: number; totalSales: number }
  >(
    ((salesTotals ?? []) as BranchSalesTotalRow[]).map((row) => [
      String(row.branch_id),
      {
        paidOrders: Number(row.paid_orders ?? 0),
        totalSales: Number(row.total_sales_cents ?? 0),
      },
    ]),
  );
  const storefrontOrigin = await requestStorefrontOrigin(perm?.tenantId);

  return (
    <div className="flex flex-col gap-5">
      <AdminModuleHeader
        icon="sucursales"
        title="Sucursales"
        branchName={perm?.branchContext?.active.name}
        subtitle="Puntos de operación, inventario y caja"
        actions={
          perm?.permissions.sucursales_gestionar ? (
            <Link
              href="/admin/sucursales/nuevo"
              className={`${adminToolbarBtnBaseClass} ${adminToolbarBtnIdleClass}`}
            >
              + Nueva sucursal
            </Link>
          ) : null
        }
      />

      {(branches ?? []).length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {(branches ?? []).map((branch) => {
            const logoUrl = storagePublicObjectUrl(branch.logo_path);
            const totals = totalsByBranch.get(String(branch.id)) ?? {
              paidOrders: 0,
              totalSales: 0,
            };
            const isCurrent = branch.id === perm?.branchContext?.active.id;
            const storeUrl = storefrontUrlForBranch(storefrontOrigin, {
              code: String(branch.code ?? ""),
              isDefault: branch.is_default === true,
            });
            const storeLabel = storefrontUrlLabel(storeUrl);
            const storeHref = storefrontPathForBranch({
              code: String(branch.code ?? ""),
              isDefault: branch.is_default === true,
            });
            return (
              <article
                key={branch.id}
                className={`relative flex min-h-56 cursor-pointer flex-col rounded-xl border bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-md dark:bg-zinc-900 ${
                  isCurrent
                    ? "border-[var(--admin-coral)]"
                    : "border-zinc-200 dark:border-zinc-800"
                }`}
              >
                <form action={switchBranchAction}>
                  <input type="hidden" name="branch_id" value={branch.id} />
                  <input
                    type="hidden"
                    name="return_to"
                    value="/admin"
                  />
                  <button
                    type="submit"
                    className="absolute inset-0 z-10 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-coral)] focus-visible:ring-offset-2"
                  >
                    <span className="sr-only">
                      Entrar a la sucursal {branch.name}
                    </span>
                  </button>
                </form>
                <div className="flex items-start justify-between gap-3">
                  {logoUrl ? (
                    <Image
                      src={logoUrl}
                      alt={`Logo de ${branch.name}`}
                      width={64}
                      height={64}
                      unoptimized={shouldUnoptimizeStorageImageUrl(logoUrl)}
                      className="size-14 rounded-xl border border-zinc-200 bg-white object-cover dark:border-zinc-700"
                    />
                  ) : (
                    <div className="flex size-14 items-center justify-center rounded-xl bg-zinc-100 text-xl font-medium text-zinc-500 dark:bg-zinc-800 dark:text-zinc-500">
                      {String(branch.name).trim().charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="flex flex-wrap justify-end gap-x-3 gap-y-1 text-sm">
                  {branch.id === perm?.branchContext?.active.id ? (
                    <StatusDot tone="green">Activa</StatusDot>
                  ) : null}
                  {branch.is_default ? (
                    <StatusDot tone="gray">Predeterminada</StatusDot>
                  ) : null}
                  {!branch.is_active ? (
                    <StatusDot tone="red">Inactiva</StatusDot>
                  ) : null}
                </div>
                </div>

                <div className="mt-4 min-w-0">
                  <h2 className="truncate text-lg font-medium text-zinc-950 dark:text-white">
                    {branch.name}
                  </h2>
                  <p className="text-sm text-zinc-500">{branch.code}</p>
                  <Link
                    href={storeHref}
                    title={storeUrl}
                    className="relative z-20 mt-1 block truncate text-xs font-medium text-zinc-700 underline-offset-2 hover:underline dark:text-zinc-200"
                  >
                    {storeLabel}
                  </Link>
                </div>

                <div className="mt-5">
                  <p className="text-zinc-500 text-sm">
                    Total vendido
                  </p>
                  <p className="mt-1 text-2xl font-medium tracking-tight text-zinc-950 dark:text-white">
                    {formatCop(totals.totalSales)}
                  </p>
                  <p className="mt-1 text-sm text-zinc-500">
                    {totals.paidOrders}{" "}
                    {totals.paidOrders === 1 ? "venta pagada" : "ventas pagadas"}
                  </p>
                </div>

                {perm?.permissions.sucursales_gestionar ? (
                  <Link
                    href={`/admin/sucursales/${branch.id}/edit`}
                    className="relative z-20 mt-5 inline-flex w-fit rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"
                  >
                    Editar sucursal
                  </Link>
                ) : null}
              </article>
            );
          })}
        </div>
      ) : (
        <p className="text-center text-sm text-zinc-500 border-t border-zinc-200 pt-5 dark:border-zinc-800">
          No hay sucursales disponibles.
        </p>
      )}
    </div>
  );
}
