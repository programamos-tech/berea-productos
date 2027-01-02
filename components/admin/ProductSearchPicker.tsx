"use client";

import { useEffect, useRef, useState } from "react";
import {
  panelErrorTextClass,
  panelInputClass,
  panelMutedClass,
  panelRowClass,
  panelStrongClass,
} from "@/lib/panel-styles";
import { useDismiss } from "@/lib/use-dismiss";

export type ProductSearchHit = {
  id: string;
  name: string;
  reference: string | null;
  price_cents: number;
  cost_cents: number | null;
  has_vat: boolean | null;
  vat_percent: number | null;
  is_published: boolean | null;
  stock_local: number;
};

/** Buscador que agrega productos a una lista (traslado, kit). */
export function ProductSearchPicker({
  id,
  branchId = "",
  addedIds,
  requireStock = false,
  disabled = false,
  onPick,
}: {
  id: string;
  /** Sucursal de la que se muestra el stock; vacío es la activa. */
  branchId?: string;
  addedIds: string[];
  /** Solo deja agregar lo que tiene stock. */
  requireStock?: boolean;
  disabled?: boolean;
  onPick: (hit: ProductSearchHit) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<{
    key: string;
    /** `null` si la búsqueda falló. */
    hits: ProductSearchHit[] | null;
  }>({ key: "", hits: [] });
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  useDismiss(boxRef, open, setOpen);

  const q = query.trim();
  const searching = result.key !== `${branchId}|${q}`;
  const hits = searching ? [] : (result.hits ?? []);

  useEffect(() => {
    if (!q) return;
    const key = `${branchId}|${q}`;
    const controller = new AbortController();
    const handle = window.setTimeout(() => {
      fetch(
        `/api/admin/products-search?q=${encodeURIComponent(q)}${
          branchId ? `&branch=${encodeURIComponent(branchId)}` : ""
        }`,
        { signal: controller.signal },
      )
        .then((response) => {
          if (!response.ok) throw new Error(String(response.status));
          return response.json();
        })
        .then((body: { products?: ProductSearchHit[] }) =>
          setResult({
            key,
            hits: [...(body.products ?? [])].sort(
              (a, b) => Number(b.stock_local > 0) - Number(a.stock_local > 0),
            ),
          }),
        )
        .catch(() => {
          if (!controller.signal.aborted) setResult({ key, hits: null });
        });
    }, 220);
    return () => {
      window.clearTimeout(handle);
      controller.abort();
    };
  }, [branchId, q]);

  const canPick = (hit: ProductSearchHit) =>
    !disabled &&
    !addedIds.includes(hit.id) &&
    (!requireStock || hit.stock_local >= 1);

  function pick(hit: ProductSearchHit) {
    if (!canPick(hit)) return;
    onPick(hit);
    setQuery("");
    setOpen(false);
    inputRef.current?.focus();
  }

  return (
    <div ref={boxRef} className="relative">
      <label htmlFor={id} className="sr-only">
        Buscar producto
      </label>
      <input
        ref={inputRef}
        id={id}
        value={query}
        onFocus={() => setOpen(true)}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          // Enter (o el lector de códigos) agrega el producto; nunca envía el formulario.
          event.preventDefault();
          const exact = hits.find(
            (hit) => hit.reference?.trim().toLowerCase() === q.toLowerCase(),
          );
          const found = exact ?? (hits.length === 1 ? hits[0] : undefined);
          if (found) pick(found);
        }}
        disabled={disabled}
        placeholder="Agregar por nombre o referencia"
        autoComplete="off"
        className={panelInputClass}
      />
      {open && q ? (
        <div className="admin-panel-scroll absolute inset-x-0 top-full z-20 mt-1.5 max-h-80 overflow-y-auto rounded-lg border border-zinc-200 bg-white px-4 shadow-lg shadow-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-950 dark:shadow-black/40">
          {searching ? (
            <p className={`py-4 text-body ${panelMutedClass}`}>Buscando…</p>
          ) : result.hits === null ? (
            <p role="alert" className={`py-4 text-body ${panelErrorTextClass}`}>
              No se pudo buscar. Revisa la conexión e inténtalo otra vez.
            </p>
          ) : hits.length === 0 ? (
            <p className={`py-4 text-body ${panelMutedClass}`}>
              No hay productos con «{q}».
            </p>
          ) : (
            <ul role="list">
              {hits.map((hit) => (
                <li key={hit.id} className={`first:border-t-0 ${panelRowClass}`}>
                  <button
                    type="button"
                    disabled={!canPick(hit)}
                    onClick={() => pick(hit)}
                    className="flex min-h-14 w-full items-center justify-between gap-4 py-2.5 text-left disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="min-w-0">
                      <span
                        className={`block text-body font-medium ${panelStrongClass}`}
                      >
                        {hit.name}
                      </span>
                      {hit.reference ? (
                        <span className={`block text-caption ${panelMutedClass}`}>
                          {hit.reference}
                        </span>
                      ) : null}
                    </span>
                    <span
                      className={`shrink-0 text-body tabular-nums ${panelMutedClass}`}
                    >
                      {addedIds.includes(hit.id)
                        ? "Agregado"
                        : hit.stock_local < 1
                          ? "Sin stock"
                          : `Hay ${hit.stock_local}`}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
