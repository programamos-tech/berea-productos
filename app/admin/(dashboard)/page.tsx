import { Suspense } from "react";
import { ReportsPeriodFilter } from "@/components/admin/ReportsPeriodFilter";
import { ReportsMonthFilter } from "@/components/admin/ReportsMonthFilter";
import { ReportsVistaFilter } from "@/components/admin/ReportsVistaFilter";
import { ReportsAleyaExportButton } from "@/components/admin/ReportsAleyaExportButton";
import { ReportsDashboardBody } from "@/components/admin/ReportsDashboardBody";
import { ReportsHeaderMeta } from "@/components/admin/ReportsHeaderMeta";
import { ReportsRefreshButton } from "@/components/admin/ReportsRefreshButton";
import {
  ReportsNavPendingProvider,
  ReportsPendingSwap,
} from "@/components/admin/ReportsNavPending";
import { AdminModuleHeader } from "@/components/admin/AdminModuleHeader";
import { ReportsNavPendingBadge } from "@/components/admin/ReportsNavPendingBadge";
import {
  ReportActivityFeed,
  ReportActivityFeedSkeleton,
} from "@/components/admin/ReportActivityFeed";
import {
  ReportExtrasSection,
  ReportExtrasSkeleton,
} from "@/components/admin/ReportExtrasSection";
import {
  ReportMonthlyChartSection,
  ReportTopsBlock,
} from "@/components/admin/ReportMonthlyChartsSection";
import {
  currentYearMonthInReportStore,
  parseReportRangeFromSearchParams,
  parseReportTiendaMonthFromSearchParams,
  parseReportVistaFromSearchParams,
  prettyReportPeriodLabel,
  prettyYearMonthLabel,
  reportTiendaMonthRange,
  todayYmdInReportStore,
} from "@/lib/admin-report-range";
import { adminLandingPath } from "@/lib/admin-landing";
import { loadAdminPermissions } from "@/lib/load-admin-permissions";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const reportsViewportClass = "w-full min-w-0 max-w-full overflow-x-clip pb-8";

const sectionClass = "mt-9 border-t border-zinc-200 pt-8 dark:border-zinc-800";

function ReportsKpisSkeleton() {
  return (
    <div
      className="grid shrink-0 grid-cols-2 gap-x-4 gap-y-4 sm:gap-x-6 sm:gap-y-5 md:grid-cols-3"
      role="status"
    >
      <span className="sr-only">Cargando métricas…</span>
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="h-16 animate-pulse rounded-lg bg-zinc-100/50 dark:bg-zinc-900/50 motion-reduce:animate-none"
        />
      ))}
    </div>
  );
}

export default async function AdminHomePage({ searchParams }: PageProps) {
  const perm = await loadAdminPermissions();
  if (!perm) redirect("/admin/login");
  if (!perm.permissions.inicio_reportes) {
    redirect(adminLandingPath(perm.permissions));
  }

  const sp = await searchParams;
  const todayKey = todayYmdInReportStore();
  const canSeeTiendaVista = Boolean(perm.permissions.reportes_tienda);
  const vistaRaw = parseReportVistaFromSearchParams(sp);
  if (!canSeeTiendaVista && vistaRaw === "tienda") {
    redirect(`/admin?vista=dia&from=${todayKey}&to=${todayKey}`);
  }
  const currentYm = currentYearMonthInReportStore();
  const vista = canSeeTiendaVista ? vistaRaw : "dia";
  const tiendaYm = parseReportTiendaMonthFromSearchParams(sp, todayKey);
  const urlRange = parseReportRangeFromSearchParams(sp, todayKey);
  const { from: rangeFrom, to: rangeTo } =
    vista === "tienda"
      ? reportTiendaMonthRange(tiendaYm, todayKey)
      : urlRange;
  const isCurrentTiendaMonth = vista === "tienda" && tiendaYm === currentYm;
  const periodLabel =
    vista === "tienda"
      ? isCurrentTiendaMonth
        ? `${prettyYearMonthLabel(tiendaYm)} · hasta hoy`
        : prettyYearMonthLabel(tiendaYm)
      : prettyReportPeriodLabel(rangeFrom, rangeTo, todayKey);
  // Solo el rango elegido: el gráfico de tendencia semanal ya no se muestra,
  // y ampliar fetch a 14 días extras ralentizaba el RPC de KPIs.
  const fetchFrom = rangeFrom;
  const fetchTo = rangeTo;
  const dashChartFrom = rangeFrom;
  const dashChartTo = rangeTo;
  const dashTrendCurrentFrom = rangeFrom;
  const dashTrendCurrentTo = rangeTo;
  const dashTrendPriorFrom = rangeFrom;
  const dashTrendPriorTo = rangeTo;

  const streamKey = `${vista}-${rangeFrom}-${rangeTo}`;

  return (
    <Suspense fallback={<div className={reportsViewportClass} />}>
      <ReportsNavPendingProvider>
        <div className={reportsViewportClass}>
          <AdminModuleHeader
            icon="reportes"
            title="Reportes"
            branchName={perm.branchContext?.active.name}
            subtitle={
              <ReportsHeaderMeta
                vista={vista}
                periodLabel={periodLabel}
                isCurrentTiendaMonth={isCurrentTiendaMonth}
                isSingleDay={rangeFrom === rangeTo}
              />
            }
            actionsClassName="relative flex w-full min-w-0 flex-wrap items-center gap-2 xl:w-auto xl:flex-none xl:justify-end"
            actions={
              <>
              <ReportsVistaFilter
                vista={vista}
                todayKey={todayKey}
                allowTiendaVista={canSeeTiendaVista}
              />
              {vista === "tienda" ? (
                <ReportsMonthFilter
                  selectedYm={tiendaYm}
                  currentYm={currentYm}
                />
              ) : (
                <ReportsPeriodFilter
                  rangeFrom={rangeFrom}
                  rangeTo={rangeTo}
                  todayKey={todayKey}
                />
              )}
              <ReportsAleyaExportButton currentYm={currentYm} />
              <ReportsRefreshButton />
              <ReportsNavPendingBadge />
              </>
            }
          />

          <div className="mt-6">
            {/* Solo KPIs esperan el cambio de vista/rango; gráfica y actividad siguen visibles. */}
            <ReportsPendingSwap fallback={<ReportsKpisSkeleton />}>
              <Suspense
                key={`kpis-${streamKey}`}
                fallback={<ReportsKpisSkeleton />}
              >
                <ReportsDashboardBody
                  rangeFrom={rangeFrom}
                  rangeTo={rangeTo}
                  chartFrom={dashChartFrom}
                  chartTo={dashChartTo}
                  salesTrendCurrentFrom={dashTrendCurrentFrom}
                  salesTrendCurrentTo={dashTrendCurrentTo}
                  salesTrendPriorFrom={dashTrendPriorFrom}
                  salesTrendPriorTo={dashTrendPriorTo}
                  fetchFrom={fetchFrom}
                  fetchTo={fetchTo}
                  periodLabel={periodLabel}
                  todayKey={todayKey}
                  vista={vista}
                />
              </Suspense>
            </ReportsPendingSwap>

            {/* Primero las gráficas; las listas van al final. */}
            <div className={sectionClass}>
              <ReportMonthlyChartSection
                todayKey={todayKey}
                rangeFrom={rangeFrom}
                rangeTo={rangeTo}
              />
            </div>

            <div className={sectionClass}>
              <Suspense
                key={`extras-${rangeFrom}-${rangeTo}`}
                fallback={<ReportExtrasSkeleton />}
              >
                <ReportExtrasSection from={rangeFrom} to={rangeTo} />
              </Suspense>
            </div>

            <div className={sectionClass}>
              <ReportTopsBlock
                rangeFrom={rangeFrom}
                rangeTo={rangeTo}
                periodLabel={periodLabel}
              />
            </div>

            <div className={sectionClass}>
              <Suspense fallback={<ReportActivityFeedSkeleton />}>
                <ReportActivityFeed />
              </Suspense>
            </div>
          </div>
        </div>
      </ReportsNavPendingProvider>
    </Suspense>
  );
}
