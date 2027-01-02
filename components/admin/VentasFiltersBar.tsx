"use client";

import { RefreshCw, Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ListFilters } from "@/components/admin/ListFilters";
import { AdminPeriodFilter } from "@/components/admin/AdminPeriodFilter";
import {
  panelInputClass,
  panelMutedClass,
  panelSecondaryBtnClass,
} from "@/lib/panel-styles";
import type { VentaEstadoFilter, VentaPagoFilter } from "@/lib/ventas-sales";

function buildQuery(
  pathname: string,
  next: {
    q?: string;
    status?: VentaEstadoFilter;
    payment?: VentaPagoFilter;
    from?: string;
    to?: string;
  },
  current: URLSearchParams,
) {
  const p = new URLSearchParams(current.toString());
  if (next.q !== undefined) {
    if (next.q.trim()) p.set("q", next.q.trim());
    else p.delete("q");
  }
  if (next.status !== undefined) {
    if (next.status === "all") p.delete("status");
    else p.set("status", next.status);
  }
  if (next.payment !== undefined) {
    if (next.payment === "all") p.delete("payment");
    else p.set("payment", next.payment);
  }
  if (next.from !== undefined) {
    const t = next.from.trim();
    if (t) p.set("from", t);
    else p.delete("from");
  }
  if (next.to !== undefined) {
    const t = next.to.trim();
    if (t) p.set("to", t);
    else p.delete("to");
  }
  if (
    next.q !== undefined ||
    next.status !== undefined ||
    next.payment !== undefined ||
    next.from !== undefined ||
    next.to !== undefined
  ) {
    p.delete("page");
  }
  const qs = p.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

type VentasFiltersBarProps = {
  initialQ: string;
  initialFrom: string;
  initialTo: string;
  /** Día de hoy en la hora de la tienda. */
  today: string;
};

export function VentasFiltersBar({
  initialQ,
  initialFrom,
  initialTo,
  today,
}: VentasFiltersBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [q, setQ] = useState(initialQ);
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const status = (searchParams.get("status") ?? "all") as VentaEstadoFilter;
  const payment = (searchParams.get("payment") ?? "all") as VentaPagoFilter;

  /* eslint-disable react-hooks/set-state-in-effect -- sincronizar con la URL (atrás/adelante), mismo patrón que egresos */
  useEffect(() => {
    setQ(searchParams.get("q") ?? "");
    setFrom(searchParams.get("from") ?? "");
    setTo(searchParams.get("to") ?? "");
  }, [searchParams]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const pushQuery = useCallback(
    (patch: {
      q?: string;
      status?: VentaEstadoFilter;
      payment?: VentaPagoFilter;
      from?: string;
      to?: string;
    }) => {
      const url = buildQuery(pathname, patch, searchParams);
      router.replace(url);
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

  return (
    <ListFilters
      className="sm:grid-cols-2 sm:gap-2 lg:flex lg:flex-wrap"
      activeCount={
        Number(Boolean(from || to)) +
        Number(status !== "all") +
        Number(payment !== "all")
      }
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
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Factura o cliente"
            className={`${panelInputClass} !pl-10`}
            autoComplete="off"
            aria-label="Buscar por factura o cliente"
          />
        </div>
      }
    >
      <AdminPeriodFilter
        today={today}
        from={from}
        to={to}
        className="max-lg:col-span-2 lg:!w-44"
        onChange={(next) => {
          if (next.from !== undefined) setFrom(next.from);
          if (next.to !== undefined) setTo(next.to);
          pushQuery(next);
        }}
      />
      <select
        value={status}
        onChange={(e) =>
          pushQuery({ status: e.target.value as VentaEstadoFilter })
        }
        className={`${panelInputClass} lg:!w-44`}
        aria-label="Filtrar por estado"
      >
        <option value="all">Todos los estados</option>
        <option value="paid">Finalizada</option>
        <option value="quotation">Cotización</option>
        <option value="cancelled">Anulada</option>
        <option value="pending">Pendiente</option>
        <option value="failed">Fallida</option>
      </select>
      <select
        value={payment}
        onChange={(e) =>
          pushQuery({ payment: e.target.value as VentaPagoFilter })
        }
        className={`${panelInputClass} lg:!w-44`}
        aria-label="Filtrar por forma de pago"
      >
        <option value="all">Todos los pagos</option>
        <option value="cash">Efectivo</option>
        <option value="transfer">Transferencia</option>
        <option value="card">Datáfono</option>
        <option value="mixed">Mixto</option>
        <option value="credit">Crédito</option>
        <option value="online">En línea</option>
      </select>
    </ListFilters>
  );
}

export function VentasRefreshButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => router.refresh()}
      className={`${panelSecondaryBtnClass} w-11`}
      aria-label="Actualizar ventas"
      title="Actualizar"
    >
      <RefreshCw
        className="size-[18px] shrink-0"
        strokeWidth={1.65}
        aria-hidden
      />
    </button>
  );
}
