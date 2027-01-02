"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { ListFilters } from "@/components/admin/ListFilters";
import { AdminPeriodFilter } from "@/components/admin/AdminPeriodFilter";
import { panelInputClass, panelMutedClass } from "@/lib/panel-styles";

export type CajaStatusFilter = "all" | "open" | "closed";

function buildCajaQuery(
  pathname: string,
  patch: {
    q?: string;
    status?: CajaStatusFilter;
    from?: string;
    to?: string;
  },
  current: URLSearchParams,
) {
  const p = new URLSearchParams(current.toString());
  for (const [key, val] of Object.entries(patch)) {
    if (val === undefined) continue;
    const t = String(val).trim();
    if (!t || (key === "status" && t === "all")) p.delete(key);
    else p.set(key, t);
  }
  p.delete("page");
  // Keep operational query flags (error / preview) out of filter resets only when clearing page
  const qs = p.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

type Props = {
  initialQ: string;
  initialStatus: CajaStatusFilter;
  initialFrom: string;
  initialTo: string;
  /** Día de hoy en la hora de la tienda. */
  today: string;
};

export function CashRegisterFiltersBar({
  initialQ,
  initialStatus,
  initialFrom,
  initialTo,
  today,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [q, setQ] = useState(initialQ);
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const status = (searchParams.get("status") ??
    initialStatus) as CajaStatusFilter;

  useEffect(() => {
    setQ(searchParams.get("q") ?? "");
    setFrom(searchParams.get("from") ?? "");
    setTo(searchParams.get("to") ?? "");
  }, [searchParams]);

  const pushQuery = useCallback(
    (patch: {
      q?: string;
      status?: CajaStatusFilter;
      from?: string;
      to?: string;
    }) => {
      router.replace(buildCajaQuery(pathname, patch, searchParams));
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

  const statusValue: CajaStatusFilter =
    status === "open" || status === "closed" ? status : "all";

  return (
    <ListFilters
      className="sm:grid-cols-2 sm:gap-2 lg:flex lg:flex-wrap"
      activeCount={Number(Boolean(from || to)) + Number(statusValue !== "all")}
      clearHref={
        initialQ ? `${pathname}?q=${encodeURIComponent(initialQ)}` : pathname
      }
      search={
        <div className="relative min-w-0 sm:col-span-2 lg:flex-1">
          <Search
            className={`pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 ${panelMutedClass}`}
            strokeWidth={1.65}
            aria-hidden
          />
          <input
            name="q"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Nota o día"
            className={`${panelInputClass} !pl-10`}
            autoComplete="off"
            aria-label="Buscar cierres por día o nota"
          />
        </div>
      }
    >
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
      <select
        value={statusValue}
        onChange={(e) =>
          pushQuery({ status: e.target.value as CajaStatusFilter })
        }
        className={`${panelInputClass} lg:!w-44`}
        aria-label="Filtrar por estado de caja"
      >
        <option value="all">Todos los estados</option>
        <option value="open">Abierta</option>
        <option value="closed">Cerrada</option>
      </select>
    </ListFilters>
  );
}
