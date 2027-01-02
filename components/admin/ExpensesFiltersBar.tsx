"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { ListFilters } from "@/components/admin/ListFilters";
import { AdminPeriodFilter } from "@/components/admin/AdminPeriodFilter";
import { expenseConceptFilterOptions } from "@/lib/expense-concepts";
import { panelInputClass, panelMutedClass } from "@/lib/panel-styles";

function buildExpensesQuery(
  pathname: string,
  patch: { q?: string; concept?: string; from?: string; to?: string },
  current: URLSearchParams,
) {
  const p = new URLSearchParams(current.toString());
  for (const [key, val] of Object.entries(patch)) {
    if (val === undefined) continue;
    const t = String(val).trim();
    if (!t || (key === "concept" && t === "all")) p.delete(key);
    else p.set(key, t);
  }
  p.delete("page");
  const qs = p.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

type Props = {
  initialQ: string;
  initialConcept: string;
  initialFrom: string;
  initialTo: string;
  conceptOptions?: string[];
  /** Día de hoy en la hora de la tienda. */
  today: string;
};

export function ExpensesFiltersBar({
  initialQ,
  initialConcept,
  initialFrom,
  initialTo,
  conceptOptions,
  today,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const CONCEPT_OPTIONS =
    conceptOptions && conceptOptions.length > 0
      ? conceptOptions
      : expenseConceptFilterOptions();

  const [q, setQ] = useState(initialQ);
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const concept = (searchParams.get("concept") ?? initialConcept) || "all";

  useEffect(() => {
    setQ(searchParams.get("q") ?? "");
    setFrom(searchParams.get("from") ?? "");
    setTo(searchParams.get("to") ?? "");
  }, [searchParams]);

  const pushQuery = useCallback(
    (patch: { q?: string; concept?: string; from?: string; to?: string }) => {
      router.replace(buildExpensesQuery(pathname, patch, searchParams));
    },
    [pathname, router, searchParams],
  );

  useEffect(() => {
    const t = setTimeout(() => {
      const urlQ = searchParams.get("q") ?? "";
      if (q.trim() === urlQ.trim()) return;
      pushQuery({ q });
    }, 380);
    return () => clearTimeout(t);
  }, [q, pushQuery, searchParams]);

  const conceptValue =
    concept && CONCEPT_OPTIONS.includes(concept) ? concept : "all";

  return (
    <ListFilters
      className="sm:grid-cols-2 sm:gap-2 lg:flex lg:flex-wrap"
      activeCount={Number(Boolean(from || to)) + Number(conceptValue !== "all")}
      clearHref={
        initialQ ? `${pathname}?q=${encodeURIComponent(initialQ)}` : pathname
      }
      search={
        <div className="relative min-w-0 sm:col-span-2 lg:flex-1">
          <Search
            className={`pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 ${panelMutedClass}`}
            strokeWidth={1.75}
            aria-hidden
          />
          <input
            name="q"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Concepto o nota"
            className={`${panelInputClass} !pl-10`}
            autoComplete="off"
            aria-label="Buscar gastos por concepto o nota"
          />
        </div>
      }
    >
      <select
        value={conceptValue}
        onChange={(e) => pushQuery({ concept: e.target.value })}
        className={`${panelInputClass} lg:!w-48`}
        aria-label="Filtrar por concepto"
      >
        <option value="all">Conceptos</option>
        {CONCEPT_OPTIONS.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
      <AdminPeriodFilter
        today={today}
        from={from}
        to={to}
        className="lg:!w-44"
        onChange={(next) => {
          if (next.from !== undefined) setFrom(next.from);
          if (next.to !== undefined) setTo(next.to);
          pushQuery(next);
        }}
      />
    </ListFilters>
  );
}
