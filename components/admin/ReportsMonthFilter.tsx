"use client";

import {
  prettyYearMonthLabel,
  recentYearMonthsInclusive,
} from "@/lib/admin-report-range";
import {
  adminToolbarBtnBaseClass,
  adminToolbarBtnIdleClass,
} from "@/lib/admin-ui";
import {
  ReportsMonthList,
  reportsPanelClass,
  sentenceCase,
} from "@/components/admin/ReportsMonthList";
import { useReportsNavPending } from "@/components/admin/ReportsNavPending";
import { useDismiss } from "@/lib/use-dismiss";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";

const MONTHS_SHORT = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
] as const;

function mobileMonthLabel(ym: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(ym.trim());
  if (!match) return ym;
  const month = MONTHS_SHORT[Number(match[2]) - 1];
  if (!month) return ym;
  return `${month} ${match[1].slice(2)}`;
}

export function ReportsMonthFilter({
  selectedYm,
  currentYm,
  monthsBack = 12,
}: {
  selectedYm: string;
  currentYm: string;
  monthsBack?: number;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { markNav, isPending: navPending } = useReportsNavPending();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const busy = pending || navPending;

  const months = useMemo(
    () => recentYearMonthsInclusive(currentYm, Math.max(1, monthsBack)),
    [currentYm, monthsBack],
  );

  function hrefForMonth(ym: string): string {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("vista");
    params.delete("from");
    params.delete("to");
    if (ym === currentYm) {
      params.delete("mes");
    } else {
      params.set("mes", ym);
    }
    const qs = params.toString();
    return qs ? `/admin?${qs}` : "/admin";
  }

  useDismiss(wrapRef, open, setOpen);

  useEffect(() => {
    if (!open) return;
    // Prefetch meses cercanos mientras el panel está abierto.
    for (const ym of months.slice(0, 4)) {
      router.prefetch(hrefForMonth(ym));
    }
  }, [open, months, router, searchParams, currentYm]);

  function selectMonth(ym: string) {
    if (busy) return;
    const href = hrefForMonth(ym);
    markNav(href);
    startTransition(() => {
      router.push(href);
      setOpen(false);
    });
  }

  const summaryFull =
    selectedYm === currentYm
      ? `${sentenceCase(prettyYearMonthLabel(selectedYm))} · hasta hoy`
      : sentenceCase(prettyYearMonthLabel(selectedYm));
  const summaryShort = sentenceCase(prettyYearMonthLabel(selectedYm));
  const summaryMobile = mobileMonthLabel(selectedYm);

  return (
    <div
      ref={wrapRef}
      className={`shrink-0 sm:relative transition-opacity ${busy ? "opacity-70" : ""}`}
      aria-busy={busy}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`${adminToolbarBtnBaseClass} ${adminToolbarBtnIdleClass}`}
        aria-expanded={open}
        aria-label={summaryFull}
        title={summaryFull}
      >
        <span className="min-w-0 truncate sm:hidden">{summaryMobile}</span>
        <span className="hidden min-w-0 truncate sm:inline">{summaryShort}</span>
        <svg
          viewBox="0 0 24 24"
          className={`size-4 shrink-0 opacity-70 transition ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          aria-hidden
        >
          <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open ? (
        <div className={`${reportsPanelClass} sm:right-auto sm:w-64`}>
          <ReportsMonthList
            label="Mes de la tienda"
            months={months}
            selectedYm={selectedYm}
            disabled={busy}
            noteFor={(ym) => (ym === currentYm ? "Hasta hoy" : null)}
            onSelect={selectMonth}
            onHover={(ym) => router.prefetch(hrefForMonth(ym))}
          />
        </div>
      ) : null}
    </div>
  );
}
