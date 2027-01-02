"use client";

import type { ReportVista } from "@/lib/admin-report-range";
import {
  adminToolbarBtnActiveClass,
  adminToolbarBtnBaseClass,
} from "@/lib/admin-ui";
import { useReportsNavPending } from "@/components/admin/ReportsNavPending";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useOptimistic, useTransition } from "react";

const options: Array<{
  id: ReportVista;
  label: string;
  hint: string;
}> = [
  {
    id: "tienda",
    label: "Cómo va la tienda",
    hint: "Mes completo o en curso: caja, cuentas y resultado",
  },
  {
    id: "dia",
    label: "Caja del día",
    hint: "Ventas y cobros de hoy, de otro día o de varios días",
  },
];

function hrefForVista(
  next: ReportVista,
  searchParams: URLSearchParams,
  todayKey?: string,
): string {
  const params = new URLSearchParams(searchParams.toString());
  if (next === "tienda") {
    params.delete("vista");
    params.delete("from");
    params.delete("to");
  } else {
    params.set("vista", "dia");
    params.delete("mes");
    // Rango por defecto = hoy → URL estable y prefetchable.
    if (todayKey && !params.get("from") && !params.get("to")) {
      params.set("from", todayKey);
      params.set("to", todayKey);
    }
  }
  const qs = params.toString();
  return qs ? `/admin?${qs}` : "/admin";
}

export function ReportsVistaFilter({
  vista,
  todayKey,
  allowTiendaVista = true,
}: {
  vista: ReportVista;
  /** YYYY-MM-DD en zona de la tienda; acelera el salto a «Caja del día». */
  todayKey?: string;
  /** Propietario: ambas vistas. Administrador: solo caja del día. */
  allowTiendaVista?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { markNav, isPending: navPending } = useReportsNavPending();
  const [pending, startTransition] = useTransition();
  const [optimisticVista, setOptimisticVista] = useOptimistic(vista);
  const busy = pending || navPending;

  useEffect(() => {
    const base = new URLSearchParams(searchParams.toString());
    router.prefetch(hrefForVista("dia", base, todayKey));
    if (allowTiendaVista) router.prefetch(hrefForVista("tienda", base));
  }, [router, searchParams, todayKey, allowTiendaVista]);

  function select(next: ReportVista) {
    if (next === optimisticVista || busy) return;
    const href = hrefForVista(
      next,
      new URLSearchParams(searchParams.toString()),
      todayKey,
    );
    markNav(href);
    startTransition(() => {
      setOptimisticVista(next);
      router.push(href);
    });
  }

  if (!allowTiendaVista) return null;

  return (
    <div
      className={`flex w-full shrink-0 flex-nowrap items-center gap-1 rounded-lg bg-zinc-100 p-1 sm:inline-flex sm:w-auto sm:bg-transparent sm:p-0 dark:bg-zinc-800/80 sm:dark:bg-transparent ${busy ? "opacity-90" : ""}`}
      role="group"
      aria-label="Tipo de reporte"
      aria-busy={busy}
    >
      {options.map((opt) => {
        const active = optimisticVista === opt.id;
        const shortLabel = opt.id === "tienda" ? "Tienda" : "Caja del día";
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => select(opt.id)}
            disabled={busy}
            onMouseEnter={() => {
              router.prefetch(
                hrefForVista(
                  opt.id,
                  new URLSearchParams(searchParams.toString()),
                  todayKey,
                ),
              );
            }}
            aria-pressed={active}
            aria-label={opt.label}
            title={opt.hint}
            className={`${adminToolbarBtnBaseClass} max-sm:h-10 max-sm:flex-1 sm:shrink-0 ${active ? `${adminToolbarBtnActiveClass} max-sm:bg-white max-sm:dark:bg-zinc-950` : "border-transparent text-zinc-500 sm:hover:bg-zinc-50 dark:text-zinc-400 dark:hover:bg-zinc-800"} disabled:cursor-wait`}
          >
            <span className="xl:hidden">{shortLabel}</span>
            <span className="hidden xl:inline">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
