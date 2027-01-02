import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { InventorySubnav } from "@/components/admin/InventorySubnav";
import { StockTransfersTable } from "@/components/admin/StockTransfersTable";
import { StockTransfersFilters } from "@/components/admin/StockTransfersFilters";
import {
  requireAccountModule,
  requireAdminAnyPermission,
} from "@/lib/require-admin-permission";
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
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  await requireAccountModule("traslados");
  const perm = await requireAdminAnyPermission([
    "stock_transferir",
    "inventario_ver",
  ]);
  const sp = await searchParams;
  const status = isStockTransferStatus(sp.status) ? sp.status : null;
  const q = String(sp.q ?? "").trim();
  const needle = q.toLowerCase();
  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("stock_transfers")
    .select(
      "id,from_branch_id,to_branch_id,from_branch_name,to_branch_name,status,sent_at,stock_transfer_items(quantity,received_quantity)",
    )
    .order("sent_at", { ascending: false })
    .limit(200);
  if (status) query = query.eq("status", status);
  const { data, error } = await query;
  const today = todayYmdInReportStore();
  const accessible = new Set(perm.branchContext.available.map((branch) => branch.id));
  const rows = (data ?? [])
    .map((row) => {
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
    })
    .filter((row) => {
      if (!needle) return true;
      return [row.code, row.from, row.to, row.id].join(" ").toLowerCase().includes(needle);
    });
  const canCreate =
    Boolean(perm.permissions.stock_transferir) &&
    perm.branchContext.available.length >= 2;
  const refreshHref = status || q
    ? `/admin/traslados?${new URLSearchParams({
        ...(q ? { q } : {}),
        ...(status ? { status } : {}),
      }).toString()}`
    : "/admin/traslados";

  return (
    <div className="flex w-full min-w-0 max-w-none flex-col gap-4">
      <AdminModuleHeader
        icon="traslados"
        title="Traslados"
        branchName={perm.branchContext.active.name}
        subtitle="Productos entre sucursales"
        actions={
          <>
            <Link
              href={refreshHref}
              className={adminToolbarIconBtnClass}
              title="Actualizar"
              aria-label="Actualizar"
            >
              <RefreshCw className="size-4" strokeWidth={2.25} aria-hidden />
            </Link>
            {canCreate ? (
              <Link
                href="/admin/traslados/nuevo"
                className={`${adminToolbarBtnBaseClass} ${adminToolbarBtnIdleClass}`}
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
          <StockTransfersTable rows={rows} />
        )}
      </section>
    </div>
  );
}
