"use client";

import { SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import { panelLinkClass, panelSecondaryBtnClass } from "@/lib/panel-styles";

/**
 * Al elegir un filtro la página se vuelve a cargar y este componente se monta de nuevo.
 * Se recuerda un momento que estaba abierto para poder poner varios seguidos.
 */
let keepOpenUntil = 0;

/**
 * Buscador y filtros de un listado. En celular queda el buscador con un solo botón, que
 * abre los filtros y dice cuántos hay puestos; desde tableta se ven todos.
 */
export function ListFilters({
  search,
  children,
  activeCount,
  clearHref,
  className,
}: {
  search: ReactNode;
  /** Los filtros, sin contenedor. */
  children: ReactNode;
  activeCount: number;
  /** El mismo listado sin filtros, con la búsqueda puesta. */
  clearHref: string;
  /** Rejilla desde `sm`. En celular la pone este componente. */
  className: string;
}) {
  const [open, setOpen] = useState(() => keepOpenUntil > Date.now());
  // Al quitar los filtros se montan de nuevo, para que ninguno guarde lo que tenía.
  const [cleared, setCleared] = useState(0);
  const panelId = useId();

  return (
    <div
      className={`grid max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:gap-2 ${className}`}
    >
      {search}
      <button
        type="button"
        onClick={() => {
          keepOpenUntil = 0;
          setOpen(!open);
        }}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={
          activeCount > 0 ? `Filtros, ${activeCount} puestos` : "Filtros"
        }
        className={`${panelSecondaryBtnClass} relative w-11 sm:hidden ${
          open || activeCount > 0
            ? "!border-[var(--admin-coral)] !text-[var(--admin-coral-hover)] dark:!text-[var(--admin-coral-soft)]"
            : ""
        }`}
      >
        <SlidersHorizontal className="size-5" strokeWidth={1.75} aria-hidden />
        {activeCount > 0 ? (
          <span
            className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-[var(--admin-coral)] text-xs font-medium text-white"
            aria-hidden
          >
            {activeCount}
          </span>
        ) : null}
      </button>
      <div
        id={panelId}
        onChange={() => {
          if (open) keepOpenUntil = Date.now() + 8000;
        }}
        className={`col-span-2 grid-cols-2 gap-2 sm:contents ${open ? "grid" : "hidden"}`}
      >
        <div key={cleared} className="contents">
          {children}
        </div>
        {activeCount > 0 ? (
          <Link
            href={clearHref}
            onClick={() => setCleared((n) => n + 1)}
            className={`order-last col-span-2 inline-flex min-h-11 items-center justify-center text-body sm:hidden ${panelLinkClass}`}
          >
            Quitar filtros
          </Link>
        ) : null}
      </div>
    </div>
  );
}
