"use client";

import {
  AdminDateInput,
  ADMIN_DATE_PORTAL_SELECTOR,
} from "@/components/admin/product-form-primitives";
import { prettyReportPeriodLabel } from "@/lib/admin-report-range";
import {
  adminToolbarBtnBaseClass,
  adminToolbarBtnIdleClass,
} from "@/lib/admin-ui";
import { reportsPanelClass } from "@/components/admin/ReportsMonthList";
import { useReportsNavPending } from "@/components/admin/ReportsNavPending";
import { useDismiss } from "@/lib/use-dismiss";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";

/** En pantallas anchas la barra va a la derecha: el panel se alinea a ese lado. */
const panelClass = `${reportsPanelClass} p-4 sm:right-auto sm:w-[21rem] xl:left-auto xl:right-0`;

const tabBtn =
  "flex-1 rounded-lg px-3 py-2 transition text-body";

const outlineBtn =
  "inline-flex w-full border border-zinc-300 bg-white font-medium text-zinc-800 hover:bg-zinc-50 disabled:cursor-wait disabled:opacity-70 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-800 h-11 items-center justify-center rounded-lg px-4 text-body transition-colors";

const primaryBtn =
  "w-full px-3 font-medium disabled:cursor-wait disabled:opacity-70 inline-flex h-11 items-center justify-center rounded-lg bg-[var(--admin-coral)] text-body text-white transition-colors hover:bg-[var(--admin-coral-hover)] disabled:cursor-not-allowed disabled:opacity-50";

const labelClass =
  "text-zinc-500 dark:text-zinc-500 text-body";

export function ReportsPeriodFilter({
  rangeFrom,
  rangeTo,
  todayKey,
}: {
  rangeFrom: string;
  rangeTo: string;
  todayKey: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { markNav, isPending: navPending } = useReportsNavPending();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"day" | "range">(
    rangeFrom === rangeTo ? "day" : "range",
  );
  const [singleDay, setSingleDay] = useState(todayKey);
  const [from, setFrom] = useState(rangeFrom);
  const [to, setTo] = useState(rangeTo);
  const [pending, startTransition] = useTransition();
  const busy = pending || navPending;

  useEffect(() => {
    setFrom(rangeFrom);
    setTo(rangeTo);
    setSingleDay(rangeFrom === rangeTo ? rangeFrom : todayKey);
  }, [rangeFrom, rangeTo, todayKey]);

  useDismiss(wrapRef, open, setOpen, ADMIN_DATE_PORTAL_SELECTOR);

  const summary = useMemo(
    () => prettyReportPeriodLabel(rangeFrom, rangeTo, todayKey),
    [rangeFrom, rangeTo, todayKey],
  );

  function applyParams(nextFrom: string, nextTo: string) {
    if (busy) return;
    let a = nextFrom;
    let b = nextTo;
    if (a > b) [a, b] = [b, a];
    const params = new URLSearchParams(searchParams.toString());
    params.set("from", a);
    params.set("to", b);
    if (!params.get("vista")) params.set("vista", "dia");
    const href = `/admin?${params.toString()}`;
    markNav(href);
    startTransition(() => {
      router.push(href);
      setOpen(false);
    });
  }

  function applyToday() {
    applyParams(todayKey, todayKey);
  }

  return (
    <div
      ref={wrapRef}
      className={`min-w-0 flex-1 sm:relative sm:flex-none sm:shrink-0 transition-opacity ${busy ? "opacity-70" : ""}`}
      aria-busy={busy}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`${adminToolbarBtnBaseClass} w-full max-sm:justify-between sm:w-auto sm:max-w-[17rem] ${adminToolbarBtnIdleClass}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={summary}
        title={summary}
      >
        <span className="min-w-0 truncate">{summary}</span>
        {busy ? (
          <span className="text-body font-medium opacity-60">…</span>
        ) : (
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
        )}
      </button>

      {open ? (
        <div className={panelClass} role="dialog" aria-label="Elegir fechas">
          <button
            type="button"
            onClick={applyToday}
            disabled={busy}
            className={primaryBtn}
          >
            {busy ? "Cargando…" : "Solo hoy"}
          </button>

          <div className="mt-3 flex gap-1 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-800/80">
            <button
              type="button"
              className={`${tabBtn} ${
                tab === "day"
                  ? "bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-100"
              }`}
              onClick={() => setTab("day")}
            >
              Un día
            </button>
            <button
              type="button"
              className={`${tabBtn} ${
                tab === "range"
                  ? "bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-100"
              }`}
              onClick={() => setTab("range")}
            >
              Varios días
            </button>
          </div>

          {tab === "day" ? (
            <div className="mt-4 space-y-3">
              <p className={labelClass}>Día específico</p>
              <AdminDateInput
                name="report_day"
                value={singleDay}
                onChange={setSingleDay}
              />
              <button
                type="button"
                onClick={() => applyParams(singleDay, singleDay)}
                disabled={busy}
                className={outlineBtn}
              >
                {busy ? "Cargando…" : "Aplicar"}
              </button>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div>
                <p className={`mb-1.5 ${labelClass}`}>Desde</p>
                <AdminDateInput
                  name="report_from"
                  value={from}
                  onChange={setFrom}
                />
              </div>
              <div>
                <p className={`mb-1.5 ${labelClass}`}>Hasta</p>
                <AdminDateInput name="report_to" value={to} onChange={setTo} />
              </div>
              <button
                type="button"
                onClick={() => applyParams(from, to)}
                disabled={busy}
                className={outlineBtn}
              >
                {busy ? "Cargando…" : "Aplicar"}
              </button>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
