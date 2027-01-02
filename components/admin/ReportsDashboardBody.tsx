import {
  ReportDayCashCloseChip,
  ReportDayCashCloseChipSkeleton,
} from "@/components/admin/ReportDayCashCloseChip";
import {
  StaticCopCents,
  StaticInteger,
} from "@/components/admin/ReportsAnimatedFigures";
import { type ReportVista } from "@/lib/admin-report-range";
import { fetchAdminReportDashboardData } from "@/lib/admin-reports-data";
import { loadAdminPermissions } from "@/lib/load-admin-permissions";
import {
  fetchCashArrastreCentsForReportStart,
  fetchCashDayLiveTotals,
} from "@/lib/cash-register";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Suspense } from "react";
import { formatCop } from "@/lib/money";
import { ReportMetricInfoTip } from "@/components/admin/ReportProfitInfoTip";
import { adminCashNegativeTextClass } from "@/lib/admin-ui";
import {
  panelErrorTextClass,
  panelMutedClass,
  panelStrongClass,
} from "@/lib/panel-styles";

/** Mix de gastos: lo que salió de la caja y lo que salió de cuentas. */
const egresoCajaBarClass = "bg-[var(--admin-coral)]";
const egresoCuentasBarClass = "bg-[#cfc2f8] dark:bg-[#5b4a8f]";

function Metric({
  label,
  children,
  hint,
  labelExtra,
  main = false,
}: {
  label: string;
  children: React.ReactNode;
  hint?: React.ReactNode;
  labelExtra?: React.ReactNode;
  /** Cifra principal del reporte. */
  main?: boolean;
}) {
  return (
    // En celular cada dato es un renglón: nombre a la izquierda y valor a la derecha.
    <div
      className={
        main
          ? "min-w-0"
          : "min-w-0 max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:items-center max-sm:gap-x-4 max-sm:border-t max-sm:border-zinc-200 max-sm:py-3 max-sm:dark:border-zinc-800"
      }
    >
      <div className={`flex items-center gap-1.5 text-[15px] ${panelMutedClass}`}>
        <p>{label}</p>
        {labelExtra}
      </div>
      <div
        className={`whitespace-nowrap font-medium ${panelStrongClass} ${
          main
            ? "mt-1 text-[42px] leading-none tracking-[-0.02em] sm:text-[56px]"
            : "text-lg leading-tight sm:mt-0.5 sm:text-[22px]"
        }`}
      >
        {children}
      </div>
      {hint ? (
        <div className={`text-sm ${main ? "mt-3" : "mt-0.5 max-sm:col-span-2 sm:mt-1"} ${panelMutedClass}`}>
          {hint}
        </div>
      ) : null}
    </div>
  );
}

/** Barrita del mix de gastos: caja (coral) + cuentas (zinc suave). Solo en vista tienda. */
function EgresosMixHint({
  egresosEfectivoCents,
  egresosTransferCents,
}: {
  egresosEfectivoCents: number;
  egresosTransferCents: number;
}) {
  const cash = Math.max(0, egresosEfectivoCents);
  const transfer = Math.max(0, egresosTransferCents);
  const total = cash + transfer;
  if (total <= 0) {
    return <span>Sin gastos</span>;
  }
  const cashPct = (cash / total) * 100;
  const transferPct = (transfer / total) * 100;
  return (
    <div className="w-full min-w-0 max-w-none max-sm:mt-1.5 sm:max-w-[14rem]">
      <div
        className="flex h-1.5 w-full overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-700/50"
        aria-hidden
      >
        {cashPct > 0 ? (
          <div
            className={`h-full ${egresoCajaBarClass}`}
            style={{ width: `${cashPct}%` }}
            title={`Caja ${formatCop(cash)}`}
          />
        ) : null}
        {transferPct > 0 ? (
          <div
            className={`h-full ${egresoCuentasBarClass}`}
            style={{ width: `${transferPct}%` }}
            title={`Cuentas ${formatCop(transfer)}`}
          />
        ) : null}
      </div>
      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm tabular-nums text-zinc-500 dark:text-zinc-400">
        {cash > 0 ? (
          <span className="inline-flex min-w-0 items-center gap-1">
            <span
              className={`size-1.5 shrink-0 rounded-full ${egresoCajaBarClass}`}
              aria-hidden
            />
            <span className="truncate">Caja {formatCop(cash)}</span>
          </span>
        ) : null}
        {transfer > 0 ? (
          <span className="inline-flex min-w-0 items-center gap-1">
            <span
              className={`size-1.5 shrink-0 rounded-full ${egresoCuentasBarClass}`}
              aria-hidden
            />
            <span className="truncate">Cuentas {formatCop(transfer)}</span>
          </span>
        ) : null}
      </p>
    </div>
  );
}

export async function ReportsDashboardBody({
  rangeFrom,
  rangeTo,
  chartFrom,
  chartTo,
  salesTrendCurrentFrom,
  salesTrendCurrentTo,
  salesTrendPriorFrom,
  salesTrendPriorTo,
  fetchFrom,
  fetchTo,
  periodLabel,
  todayKey,
  vista,
}: {
  rangeFrom: string;
  rangeTo: string;
  chartFrom: string;
  chartTo: string;
  salesTrendCurrentFrom: string;
  salesTrendCurrentTo: string;
  salesTrendPriorFrom: string;
  salesTrendPriorTo: string;
  fetchFrom: string;
  fetchTo: string;
  periodLabel: string;
  todayKey: string;
  vista: ReportVista;
}) {
  let report;
  let cajaHoyCents = 0;
  try {
    const supabase = await createSupabaseServerClient();
    const dashboardPromise = fetchAdminReportDashboardData(supabase, {
      rangeFrom,
      rangeTo,
      chartFrom,
      chartTo,
      salesTrendCurrentFrom,
      salesTrendCurrentTo,
      salesTrendPriorFrom,
      salesTrendPriorTo,
      fetchFrom,
      fetchTo,
      periodLabel,
      skipStock: vista === "dia",
    });
    const cashPromise =
      vista === "tienda"
        ? Promise.resolve(0)
        : (async () => {
            // "Dinero en caja" es el esperado de hoy, no del rango del periodo.
            const arrastreHoy = await fetchCashArrastreCentsForReportStart(
              supabase,
              todayKey,
            );
            const live = await fetchCashDayLiveTotals(
              supabase,
              todayKey,
              arrastreHoy,
            );
            return live.expectedCashCents;
          })();
    const [dashboard, cash] = await Promise.all([
      dashboardPromise,
      cashPromise,
    ]);
    report = dashboard;
    cajaHoyCents = cash;
  } catch (err) {
    console.error("[admin reportes] body:", err);
    return (
      <div className="py-6 text-[15px]" role="alert">
        <p className={panelErrorTextClass}>No se pudieron cargar los reportes.</p>
        <p className={`mt-1 ${panelMutedClass}`}>
          Recarga la página o prueba de nuevo en unos segundos.
        </p>
      </div>
    );
  }

  const {
    ingresosSinIvaPeriod,
    ingresosConIvaPeriod,
    ivaRecaudadoPeriod,
    gananciaBruta,
    gananciaNeta,
    totalCobradoPedidos,
    efectivo,
    transferencia,
    ventasPagadasPeriod,
    egresosPeriod,
    egresosEfectivoCents,
    egresosTransferenciaBucketCents,
    cantidadEgresosPeriod,
    anuladas,
    stockInversionNet,
    stockInversionGross,
  } = report;

  const perm = await loadAdminPermissions();
  const canSeeExpenses = Boolean(perm?.permissions.egresos_ver);
  const canSeeCash = Boolean(perm?.permissions.caja_ver);
  const isTienda = vista === "tienda";
  const transferenciaShown = transferencia;
  const isSingleDayPeriod = !isTienda && rangeFrom === rangeTo;

  const efectivoPct =
    totalCobradoPedidos > 0
      ? Math.round((efectivo / totalCobradoPedidos) * 100)
      : null;
  const transferPct =
    totalCobradoPedidos > 0
      ? Math.round((transferencia / totalCobradoPedidos) * 100)
      : null;

  return (
    <div
      key={`reports-kpis-${vista}-${rangeFrom}-${rangeTo}`}
      className="min-w-0 max-w-full shrink-0 overflow-x-clip"
    >
      {isSingleDayPeriod && canSeeCash ? (
        <div className="mb-6 flex flex-wrap items-center gap-3 text-[15px]">
          <span className={panelMutedClass}>Cierre de caja</span>
          <Suspense fallback={<ReportDayCashCloseChipSkeleton />}>
            <ReportDayCashCloseChip dayYmd={rangeFrom} />
          </Suspense>
        </div>
      ) : null}

      <div className="grid gap-x-12 gap-y-6 sm:gap-y-7 xl:grid-cols-[auto_minmax(0,1fr)] xl:items-end">
          <Metric
            main
            label="Total ingresos"
            hint={
              <>
                IVA{" "}
                <span className="tabular-nums">{formatCop(ivaRecaudadoPeriod)}</span>
                <span className="sr-only">
                  {" "}
                  · {ventasPagadasPeriod} venta
                  {ventasPagadasPeriod === 1 ? "" : "s"}
                  {isTienda ? " del mes" : ""} · base{" "}
                  {formatCop(ingresosSinIvaPeriod)}
                </span>
              </>
            }
          >
            <StaticCopCents cents={ingresosConIvaPeriod} />
          </Metric>

          <div className="grid items-start sm:grid-cols-3 sm:gap-x-8 sm:gap-y-5">

          {isTienda ? (
            <Metric label="En caja">
              <StaticCopCents cents={efectivo} />
            </Metric>
          ) : (
            <Metric
              label="Efectivo"
              hint={
                efectivoPct != null ? (
                  <>{efectivoPct}% del cobrado</>
                ) : (
                  <>Sin cobros POS en efectivo</>
                )
              }
            >
              <StaticCopCents
                cents={efectivo}
                className={
                  efectivo < 0 ? adminCashNegativeTextClass : undefined
                }
              />
            </Metric>
          )}

          <Metric
            label={isTienda ? "En cuentas" : "Transferencia"}
            hint={
              isTienda
                ? undefined
                : transferPct != null
                  ? <>{transferPct}% del cobrado</>
                  : <>Sin cobros en transferencia</>
            }
          >
            <StaticCopCents
              cents={transferenciaShown}
              className={
                transferenciaShown < 0
                  ? adminCashNegativeTextClass
                  : undefined
              }
            />
          </Metric>

          {isTienda ? (
            <Metric
              label="Ganancia bruta"
              labelExtra={
                <ReportMetricInfoTip>
                  <p>
                    Sale del precio de venta sin IVA, menos el costo de los
                    productos.
                  </p>
                </ReportMetricInfoTip>
              }
            >
              <StaticCopCents
                cents={gananciaBruta}
                className={
                  gananciaBruta < 0
                    ? adminCashNegativeTextClass
                    : gananciaBruta > 0
                      ? undefined
                      : "text-zinc-500"
                }
              />
            </Metric>
          ) : null}

          {canSeeExpenses ? (
          <Metric
            label="Gastos"
            hint={
              isTienda ? (
                <EgresosMixHint
                  egresosEfectivoCents={egresosEfectivoCents}
                  egresosTransferCents={egresosTransferenciaBucketCents}
                />
              ) : (
                <>
                  {cantidadEgresosPeriod} registrado
                  {cantidadEgresosPeriod === 1 ? "" : "s"}
                </>
              )
            }
          >
            <StaticCopCents cents={egresosPeriod} />
          </Metric>
          ) : null}

          {isTienda ? (
            canSeeExpenses ? (
            <Metric
              label="Utilidad"
            >
              <span
                className={
                  gananciaNeta < 0
                    ? adminCashNegativeTextClass
                    : undefined
                }
              >
                {gananciaNeta < 0 ? "−" : ""}
                <StaticCopCents cents={Math.abs(gananciaNeta)} />
              </span>
            </Metric>
            ) : null
          ) : canSeeCash ? (
            <Metric label="Dinero en caja">
              <StaticCopCents
                cents={cajaHoyCents}
                className={
                  cajaHoyCents < 0
                    ? adminCashNegativeTextClass
                    : undefined
                }
              />
            </Metric>
          ) : null}

          {isTienda ? (
            <Metric
              label="Stock"
              hint={
                stockInversionGross > 0 ? (
                  <span className="tabular-nums">
                    c/IVA {formatCop(stockInversionGross)}
                  </span>
                ) : (
                  <>Inversión sin IVA</>
                )
              }
            >
              <StaticCopCents cents={stockInversionNet} />
            </Metric>
          ) : (
            <Metric label="Facturas anuladas">
              <StaticInteger value={anuladas} />
            </Metric>
          )}
          </div>
      </div>
    </div>
  );
}
