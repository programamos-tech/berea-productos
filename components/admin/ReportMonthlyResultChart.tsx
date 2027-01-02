import Link from "next/link";
import { formatCop } from "@/lib/money";
import type { MonthlyPulsePoint } from "@/lib/admin-report-monthly-pulse";
import {
  panelMutedClass,
  panelSectionTitleClass,
  panelStrongClass,
} from "@/lib/panel-styles";

function monthHref(yearMonth: string, isCurrent: boolean): string {
  if (isCurrent) return "/admin";
  return `/admin?mes=${encodeURIComponent(yearMonth)}`;
}

/** Los montos se guardan en pesos; la gráfica los muestra en millones. */
function inMillions(value: number): string {
  const millions = value / 1_000_000;
  return millions.toLocaleString("es-CO", {
    maximumFractionDigits: Math.abs(millions) >= 100 ? 0 : 1,
  });
}

/** Ingresos y gastos por mes. Cada mes abre su reporte. */
export function ReportMonthlyResultChart({
  months,
  highlightYearMonth,
  showExpenses = true,
}: {
  months: MonthlyPulsePoint[];
  highlightYearMonth?: string | null;
  showExpenses?: boolean;
}) {
  const title = showExpenses ? "Ingresos y gastos por mes" : "Ingresos por mes";

  if (months.length === 0) {
    return (
      <div className="w-full">
        <h2 className={panelSectionTitleClass}>{title}</h2>
        <p className={`mt-2 text-[15px] ${panelMutedClass}`}>
          {showExpenses
            ? "Cuando haya ventas, verás si cada mes entra más de lo que sale."
            : "Cuando haya ventas, verás cómo entran mes a mes."}
        </p>
      </div>
    );
  }

  const max = Math.max(
    ...months.map((m) =>
      showExpenses ? Math.max(m.ingresosConIva, m.egresos) : m.ingresosConIva,
    ),
    1,
  );
  const pct = (v: number) => `${(Math.max(0, v) / max) * 100}%`;

  return (
    <div className="w-full min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <h2 className={panelSectionTitleClass}>{title}</h2>
        {showExpenses ? (
          <p className={`flex gap-4 text-sm ${panelMutedClass}`}>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="size-2.5 rounded-[3px] bg-[#cfc2f8] dark:bg-[#5b4a8f]"
                aria-hidden
              />
              Ingresos
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="size-2.5 rounded-[3px] bg-[#a8a4b3] dark:bg-zinc-500"
                aria-hidden
              />
              Gastos
            </span>
          </p>
        ) : null}
      </div>

      <ol className="mt-5 flex gap-1 sm:gap-2" aria-label={title}>
        {months.map((m) => {
          const selected = highlightYearMonth
            ? highlightYearMonth === m.yearMonth
            : m.isCurrent;
          const detail = showExpenses
            ? `${m.label}: ingresos ${formatCop(m.ingresosConIva)}, gastos ${formatCop(m.egresos)}`
            : `${m.label}: ingresos ${formatCop(m.ingresosConIva)}`;
          return (
            <li key={m.yearMonth} className="min-w-0 flex-1">
              <Link
                href={monthHref(m.yearMonth, m.isCurrent)}
                prefetch={false}
                title={detail}
                aria-label={detail}
                className="group block rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-coral)]/50"
              >
                <span className="flex h-52 items-end justify-center gap-0.5 pt-6 sm:gap-1">
                  <span className="relative flex h-full w-full max-w-7 items-end">
                    <span
                      className={`relative block min-h-[3px] w-full rounded-t-md transition-colors ${
                        selected
                          ? "bg-[var(--admin-coral)]"
                          : "bg-[#e5defc] group-hover:bg-[#cfc2f8] dark:bg-[#3a3058] dark:group-hover:bg-[#5b4a8f]"
                      }`}
                      style={{ height: pct(m.ingresosConIva) }}
                    >
                      <span
                        className={`absolute bottom-full left-1/2 mb-1 -translate-x-1/2 text-xs sm:text-[13px] ${
                          selected
                            ? panelStrongClass
                            : `max-sm:hidden ${panelMutedClass}`
                        }`}
                      >
                        {inMillions(m.ingresosConIva)}
                      </span>
                    </span>
                  </span>
                  {showExpenses ? (
                    <span
                      className="block min-h-[3px] w-1.5 shrink-0 rounded-t-[3px] bg-[#a8a4b3] sm:w-2 dark:bg-zinc-500"
                      style={{ height: pct(m.egresos) }}
                    />
                  ) : null}
                </span>
                <span
                  className={`mt-2 block text-center text-xs sm:text-sm ${
                    selected ? panelStrongClass : panelMutedClass
                  }`}
                >
                  {m.shortLabel.slice(0, 3)}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      <p className={`mt-3 text-sm ${panelMutedClass}`}>
        Ingresos en millones de pesos
      </p>
    </div>
  );
}
