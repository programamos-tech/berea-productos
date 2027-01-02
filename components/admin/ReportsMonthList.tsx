"use client";

import { prettyYearMonthLabel } from "@/lib/admin-report-range";

/**
 * Panel de los filtros de Reportes. En celular ocupa el ancho de la pantalla
 * (el contenedor con `relative` es la barra de filtros); desde `sm` cuelga de
 * su botón. Cada filtro pone su ancho y el lado del que se alinea.
 */
export const reportsPanelClass =
  "absolute inset-x-0 z-40 mt-1.5 rounded-lg border border-zinc-200 bg-white shadow-lg shadow-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-900 dark:shadow-black/40";

export function sentenceCase(label: string): string {
  const t = label.trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
}

/** Lista de meses, uno por línea: la usan el filtro de mes y Exportar. */
export function ReportsMonthList({
  label,
  months,
  selectedYm,
  disabled,
  noteFor,
  onSelect,
  onHover,
}: {
  label: string;
  months: string[];
  selectedYm?: string;
  disabled: boolean;
  /** Nota gris a la derecha del mes (p. ej. «Hasta hoy»). */
  noteFor?: (ym: string) => string | null;
  onSelect: (ym: string) => void;
  onHover?: (ym: string) => void;
}) {
  return (
    <ul
      aria-label={label}
      className="max-h-[50dvh] overflow-y-auto overscroll-contain p-1.5 sm:max-h-[max(14rem,calc(100dvh-19rem))]"
    >
      {months.map((ym) => {
        const active = ym === selectedYm;
        const note = noteFor?.(ym);
        return (
          <li key={ym}>
            <button
              type="button"
              aria-current={active || undefined}
              disabled={disabled}
              onMouseEnter={() => onHover?.(ym)}
              onClick={() => onSelect(ym)}
              className={`flex h-11 w-full items-center justify-between gap-3 whitespace-nowrap rounded-lg px-3 text-left text-body text-zinc-900 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--admin-coral)]/50 disabled:cursor-wait sm:h-10 dark:text-zinc-100 ${
                active
                  ? "bg-[var(--admin-coral-mist)] font-medium dark:bg-zinc-800"
                  : "hover:bg-zinc-50 dark:hover:bg-zinc-800"
              }`}
            >
              {sentenceCase(prettyYearMonthLabel(ym))}
              {note ? (
                <span className="text-caption font-normal text-zinc-500 dark:text-zinc-400">
                  {note}
                </span>
              ) : null}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
