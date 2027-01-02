import Link from "next/link";
import { redirect } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { AdminPagination } from "@/components/admin/AdminPagination";
import { InventorySubnav } from "@/components/admin/InventorySubnav";
import { StockTransfersTable } from "@/components/admin/StockTransfersTable";
import { StockTransfersFilters } from "@/components/admin/StockTransfersFilters";
import {
  requireAccountModule,
  requireAdminAnyPermission,
} from "@/lib/require-admin-permission";
import {
  fetchStockTransfersPage,
  STOCK_TRANSFERS_PAGE_SIZE,
} from "@/lib/supabase/admin-stock-transfers-list";
import {
  isStockTransferStatus,
  stockTransferCode,
  stockTransferWhen,
} from "@/lib/stock-transfers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminModuleHeader } from "@/components/admin/AdminModuleHeader";
import {
  adminToolbarBtnBaseClass,
  adminToolbarBtnIdleClass,
  adminToolbarIconBtnClass,
} from "@/lib/admin-ui";
import { todayYmdInReportStore } from "@/lib/admin-report-range";
import { panelErrorTextClass, panelMutedClass } from "@/lib/panel-styles";

export const dynamic = "force-dynamic";

export default async function AdminTrasladosPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; page?: string }>;
}) {
  await requireAccountModule("traslados");
  const perm = await requireAdminAnyPermission([
    "stock_transferir",
    "inventario_ver",
  ]);
  const sp = await searchParams;
  const status = isStockTransferStatus(sp.status) ? sp.status : null;
  const q = String(sp.q ?? "").trim();
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);
  const buildHref = (target: number) => {
    const params = new URLSearchParams({
      ...(q ? { q } : {}),
      ...(status ? { status } : {}),
      ...(target > 1 ? { page: String(target) } : {}),
    }).toString();
    return params ? `/admin/traslados?${params}` : "/admin/traslados";
  };
  const supabase = await createSupabaseServerClient();
  const {
    rows: data,
    total,
    error,
  } = await fetchStockTransfersPage(supabase, { q, status, page });
  const lastPage = Math.max(1, Math.ceil(total / STOCK_TRANSFERS_PAGE_SIZE));
  if (!error && page > lastPage) redirect(buildHref(lastPage));
  const today = todayYmdInReportStore();
  const accessible = new Set(perm.branchContext.available.map((branch) => branch.id));
  const rows = data.map((row) => {
    const rowStatus = isStockTransferStatus(row.status) ? row.status : "in_transit";
    const items = Array.isArray(row.stock_transfer_items) ? row.stock_transfer_items : [];
    const units = items.reduce(
      (sum, item) => sum + Math.max(0, Number(item.quantity) || 0),
      0,
    );
    const received = items.reduce(
      (sum, item) => sum + Math.max(0, Number(item.received_quantity) || 0),
      0,
    );
    return {
      id: String(row.id),
      code: stockTransferCode(String(row.id), String(row.sent_at)),
      from: String(row.from_branch_name),
      to: String(row.to_branch_name),
      status: rowStatus,
      ...stockTransferWhen(String(row.sent_at), today),
      products: items.length,
      units,
      received: rowStatus === "received" ? received : null,
      canReceive:
        rowStatus === "in_transit" && accessible.has(String(row.to_branch_id)),
    };
  });
  const canCreate =
    Boolean(perm.permissions.stock_transferir) &&
    perm.branchContext.available.length >= 2;

  return (
    <div className="flex w-full min-w-0 max-w-none flex-col gap-4">
      <AdminModuleHeader
        compactOnPhone
        icon="traslados"
        title="Traslados"
        branchName={perm.branchContext.active.name}
        subtitle="Productos entre sucursales"
        actions={
          <>
            <Link
              href={buildHref(page)}
              className={adminToolbarIconBtnClass}
              title="Actualizar"
              aria-label="Actualizar"
            >
              <RefreshCw className="size-4" strokeWidth={2.25} aria-hidden />
            </Link>
            {canCreate ? (
              <Link
                href="/admin/traslados/nuevo"
                className={`${adminToolbarBtnBaseClass} ${adminToolbarBtnIdleClass} max-sm:hidden`}
              >
                + Nuevo traslado
              </Link>
            ) : null}
          </>
        }
      />

      <InventorySubnav
        active="transfers"
        showProducts={Boolean(perm.permissions.inventario_ver)}
        showKits={Boolean(perm.permissions.kits_ver)}
        showTransfers
      />

      <StockTransfersFilters q={q} status={status ?? "all"} />

      <section className="mt-2">
        {error ? (
          <p role="alert" className={`py-10 text-body ${panelErrorTextClass}`}>
            No se pudieron cargar los traslados. Actualiza la página.
          </p>
        ) : rows.length === 0 ? (
          <p className={`py-16 text-center text-body ${panelMutedClass}`}>
            {status || q
              ? "No hay traslados con esos filtros."
              : "Todavía no hay traslados."}
          </p>
        ) : (
          <>
            <StockTransfersTable rows={rows} />
            <AdminPagination
              page={page}
              pageSize={STOCK_TRANSFERS_PAGE_SIZE}
              total={total}
              buildHref={buildHref}
            />
          </>
        )}
      </section>
    </div>
  );
}
