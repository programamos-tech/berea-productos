"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { ListFilters } from "@/components/admin/ListFilters";

const fieldClass =
  "h-11 w-full min-w-0 rounded-lg border border-zinc-300 bg-white text-base text-zinc-900 transition-colors placeholder:text-zinc-500 focus:border-[var(--admin-coral)] focus:outline-none focus:ring-1 focus:ring-[var(--admin-coral)] sm:text-[15px] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-400";

export type CustomerKindFilter = "all" | "retail" | "wholesale";
/** Activos = última compra ≤ 90 días; inactivos = compraron antes; nunca = 0 compras. */
export type CustomerActivityFilter = "all" | "active" | "inactive" | "never";

function buildCustomersQuery(
  pathname: string,
  next: {
    q?: string;
    kind?: CustomerKindFilter;
    activity?: CustomerActivityFilter;
  },
  current: URLSearchParams,
) {
  const p = new URLSearchParams(current.toString());
  if (next.q !== undefined) {
    if (next.q.trim()) p.set("q", next.q.trim());
    else p.delete("q");
    p.delete("page");
  }
  if (next.kind !== undefined) {
    if (next.kind === "all") p.delete("kind");
    else p.set("kind", next.kind);
    p.delete("page");
  }
  if (next.activity !== undefined) {
    if (next.activity === "all") p.delete("activity");
    else p.set("activity", next.activity);
    p.delete("page");
  }
  const qs = p.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

type CustomersSearchBarProps = {
  initialQ: string;
  initialKind: CustomerKindFilter;
  initialActivity: CustomerActivityFilter;
};

export function CustomersSearchBar({
  initialQ,
  initialKind,
  initialActivity,
}: CustomersSearchBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [q, setQ] = useState(initialQ);
  const [kind, setKind] = useState<CustomerKindFilter>(initialKind);
  const [activity, setActivity] =
    useState<CustomerActivityFilter>(initialActivity);

  useEffect(() => {
    setQ(searchParams.get("q") ?? "");
    const k = searchParams.get("kind");
    setKind(k === "wholesale" || k === "retail" ? k : "all");
    const a = searchParams.get("activity");
    setActivity(
      a === "active" || a === "inactive" || a === "never" ? a : "all",
    );
  }, [searchParams]);

  const pushQuery = useCallback(
    (patch: {
      q?: string;
      kind?: CustomerKindFilter;
      activity?: CustomerActivityFilter;
    }) => {
      router.replace(buildCustomersQuery(pathname, patch, searchParams));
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
      className="sm:grid-cols-2 sm:gap-2 lg:flex"
      activeCount={Number(kind !== "all") + Number(activity !== "all")}
      clearHref={
        initialQ ? `${pathname}?q=${encodeURIComponent(initialQ)}` : pathname
      }
      search={
        <div className="relative min-w-0 sm:col-span-2 lg:flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-zinc-500 dark:text-zinc-400"
            strokeWidth={1.65}
            aria-hidden
          />
          <input
            name="q"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Nombre, documento, correo o teléfono"
            className={`${fieldClass} pl-10 pr-3`}
            autoComplete="off"
            aria-label="Buscar clientes"
          />
        </div>
      }
    >
      <select
        name="kind"
        value={kind}
        onChange={(e) => {
          const next = e.target.value as CustomerKindFilter;
          setKind(next);
          pushQuery({ kind: next });
        }}
        className={`${fieldClass} px-3 lg:w-48`}
        aria-label="Filtrar por tipo de cliente"
      >
        <option value="all">Todos los tipos</option>
        <option value="retail">Minoristas</option>
        <option value="wholesale">Mayoristas</option>
      </select>
      <select
        name="activity"
        value={activity}
        onChange={(e) => {
          const next = e.target.value as CustomerActivityFilter;
          setActivity(next);
          pushQuery({ activity: next });
        }}
        className={`${fieldClass} px-3 lg:w-56`}
        aria-label="Filtrar por actividad de compra"
      >
        <option value="all">Toda la actividad</option>
        <option value="active">Activos (90 días)</option>
        <option value="inactive">Inactivos</option>
        <option value="never">Sin compras</option>
      </select>
    </ListFilters>
  );
}
