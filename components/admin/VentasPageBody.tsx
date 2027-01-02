import { Suspense } from "react";
import { AdminModuleHeader } from "@/components/admin/AdminModuleHeader";
import {
  VentasFiltersBar,
  VentasRefreshButton,
} from "@/components/admin/VentasFiltersBar";
import { AdminPagination } from "@/components/admin/AdminPagination";
import { VentasSalesTable } from "@/components/admin/VentasSalesTable";
import { withTimeout } from "@/lib/async-timeout";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  fetchAdminVentasPage,
  type VentaOrderRow,
} from "@/lib/supabase/admin-ventas-list";
import { buildAdminVentasListHref } from "@/lib/admin-ventas-list-url";
import type { VentaEstadoFilter, VentaPagoFilter } from "@/lib/ventas-sales";
import { loadAdminPermissions } from "@/lib/load-admin-permissions";
import { todayYmdInReportStore } from "@/lib/admin-report-range";
import { panelMutedClass, panelWarnTextClass } from "@/lib/panel-styles";

const VENTAS_PAGE_SIZE = 20;
const VENTAS_FETCH_TIMEOUT_MS = 15_000;

export function VentasTableSkeleton() {
  return (
    <div role="status">
      <div className="h-11 animate-pulse rounded-lg bg-zinc-100 motion-reduce:animate-none dark:bg-zinc-900" />
      <p className={`mt-6 text-[15px] ${panelMutedClass}`}>Cargando ventas…</p>
      <div className="mt-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="flex animate-pulse items-center gap-6 border-t border-zinc-200 py-[19px] motion-reduce:animate-none dark:border-zinc-800"
          >
            <div className="h-4 w-14 rounded bg-zinc-100 dark:bg-zinc-800" />
            <div className="h-4 max-w-xs flex-1 rounded bg-zinc-100 dark:bg-zinc-800" />
            <div className="ml-auto h-4 w-20 rounded bg-zinc-100 dark:bg-zinc-800" />
          </div>
        ))}
      </div>
    </div>
  );
}

export async function VentasPageBody({
  qRaw,
  status,
  payment,
  urlFrom,
  urlTo,
  dateFrom,
  dateTo,
  pageRequested,
}: {
  qRaw: string;
  status: VentaEstadoFilter;
  payment: VentaPagoFilter;
  urlFrom: string | null;
  urlTo: string | null;
  dateFrom: string | null;
  dateTo: string | null;
  pageRequested: number;
}) {
  const supabase = await createSupabaseServerClient();

  let page = pageRequested;
  let pageRows: VentaOrderRow[] = [];
  let totalFiltered = 0;
  let error: string | null = null;

  try {
    const fetched = await withTimeout(
      fetchAdminVentasPage(supabase, {
        q: qRaw,
        status,
        payment,
        dateFrom,
        dateTo,
        page,
        pageSize: VENTAS_PAGE_SIZE,
      }),
      VENTAS_FETCH_TIMEOUT_MS,
    );
    if (!fetched) {
      return (
        <p role="alert" className={`text-[15px] ${panelWarnTextClass}`}>
          La carga de ventas tardó demasiado. Recarga la página o prueba de nuevo
          en unos segundos.
        </p>
      );
    }
    ({ rows: pageRows, total: totalFiltered, error } = fetched);
  } catch (err) {
    console.error("[ventas] fetchAdminVentasPage:", err);
    return (
      <p role="alert" className={`text-[15px] ${panelWarnTextClass}`}>
        No se pudieron cargar las ventas. Reintenta o contacta soporte si
        persiste.
      </p>
    );
  }

  if (error) {
    return (
      <p role="alert" className={`text-[15px] ${panelWarnTextClass}`}>
        No se pudieron cargar las ventas: {error}
      </p>
    );
  }

  const totalPages = Math.max(1, Math.ceil(totalFiltered / VENTAS_PAGE_SIZE));
  if (page > totalPages && totalFiltered > 0) {
    page = totalPages;
    ({ rows: pageRows, total: totalFiltered } = await fetchAdminVentasPage(
      supabase,
      {
        q: qRaw,
        status,
        payment,
        dateFrom,
        dateTo,
        page,
        pageSize: VENTAS_PAGE_SIZE,
      },
    ));
  }

  const buildPageHref = (p: number) =>
    buildAdminVentasListHref({
      q: qRaw,
      status,
      payment,
      from: urlFrom,
      to: urlTo,
      page: p > 1 ? p : undefined,
    });

  const orderListReturnHref = buildAdminVentasListHref({
    q: qRaw,
    status,
    payment,
    from: urlFrom,
    to: urlTo,
    page,
  });

  return (
    <div>
      <Suspense fallback={<div className="h-11" />}>
        <VentasFiltersBar
          initialQ={qRaw}
          initialFrom={urlFrom ?? ""}
          initialTo={urlTo ?? ""}
          today={todayYmdInReportStore()}
        />
      </Suspense>

      <section className="mt-6" aria-label="Listado de ventas">
        <VentasSalesTable
          rows={pageRows}
          orderListReturnHref={orderListReturnHref}
        />
        <AdminPagination
          page={page}
          pageSize={VENTAS_PAGE_SIZE}
          total={totalFiltered}
          buildHref={buildPageHref}
        />
      </section>
    </div>
  );
}

export async function VentasPageShell({
  qRaw,
  status,
  payment,
  urlFrom,
  urlTo,
  dateFrom,
  dateTo,
  pageRequested,
}: {
  qRaw: string;
  status: VentaEstadoFilter;
  payment: VentaPagoFilter;
  urlFrom: string | null;
  urlTo: string | null;
  dateFrom: string | null;
  dateTo: string | null;
  pageRequested: number;
}) {
  const suspenseKey = `${qRaw}|${status}|${payment}|${dateFrom ?? ""}|${dateTo ?? ""}|${pageRequested}`;
  const perm = await loadAdminPermissions();

  return (
    <div className="flex w-full min-w-0 flex-col gap-3 pb-8">
      <AdminModuleHeader
        compactOnPhone
        icon="ventas"
        title="Ventas"
        branchName={perm?.branchContext?.active.name}
        subtitle="Facturas de mostrador y pedidos en línea"
        actions={<VentasRefreshButton />}
      />

      <Suspense key={suspenseKey} fallback={<VentasTableSkeleton />}>
        <VentasPageBody
          qRaw={qRaw}
          status={status}
          payment={payment}
          urlFrom={urlFrom}
          urlTo={urlTo}
          dateFrom={dateFrom}
          dateTo={dateTo}
          pageRequested={pageRequested}
        />
      </Suspense>
    </div>
  );
}
