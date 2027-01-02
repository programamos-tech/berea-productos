"use client";

import { useMemo, useRef, useState } from "react";
import { ReportsMonthList } from "@/components/admin/ReportsMonthList";
import { recentYearMonthsInclusive } from "@/lib/admin-report-range";
import { useDismiss } from "@/lib/use-dismiss";

/** El último año: en enero también se puede exportar diciembre. */
const MONTHS_BACK = 12;

export function ExpensesExportButton({
  currentYm,
}: {
  currentYm: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [loadingYm, setLoadingYm] = useState<string | null>(null);

  const months = useMemo(
    () => recentYearMonthsInclusive(currentYm, MONTHS_BACK),
    [currentYm],
  );

  useDismiss(wrapRef, open, setOpen);

  async function handleExportMonth(ym: string) {
    setLoadingYm(ym);
    try {
      const res = await fetch(
        `/api/admin/expenses/export?month=${encodeURIComponent(ym)}`,
      );
      if (!res.ok) {
        let message = "No se pudo exportar.";
        try {
          const body = (await res.json()) as { error?: string };
          if (body.error) message = body.error;
        } catch {
          /* ignore */
        }
        window.alert(message);
        return;
      }
      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition") ?? "";
      const match = disposition.match(/filename="([^"]+)"/);
      const filename = match?.[1] ?? `egresos-${ym}.csv`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      setOpen(false);
    } catch {
      window.alert("Error de red al exportar. Prueba de nuevo.");
    } finally {
      setLoadingYm(null);
    }
  }

  const busy = loadingYm != null;

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={busy}
        className="inline-flex h-11 max-w-full items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3.5 text-body font-medium text-zinc-900 transition max-sm:w-11 max-sm:justify-center max-sm:px-0 hover:border-zinc-400 hover:bg-zinc-50 disabled:cursor-wait disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:border-zinc-600 dark:hover:bg-zinc-800"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Exportar CSV"
      >
        <svg
          viewBox="0 0 24 24"
          className="size-5 shrink-0 text-zinc-500 sm:size-4 dark:text-zinc-400"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          aria-hidden
        >
          <path
            d="M12 3v12m0 0l4-4m-4 4L8 11M4 19h16"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="max-sm:hidden">Exportar CSV</span>
      </button>

      {open ? (
        <div
          className="absolute right-0 top-[calc(100%+0.35rem)] z-40 w-[min(100vw-1.5rem,16rem)] overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-lg shadow-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-900"
          role="dialog"
          aria-label="Exportar egresos por mes"
        >
          <p className="border-b border-zinc-200 px-4 py-2.5 text-caption text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
            Mes a exportar
          </p>
          <ReportsMonthList
            label="Mes a exportar"
            months={months}
            disabled={busy}
            noteFor={(ym) => (ym === loadingYm ? "Exportando…" : null)}
            onSelect={(ym) => void handleExportMonth(ym)}
          />
        </div>
      ) : null}
    </div>
  );
}
