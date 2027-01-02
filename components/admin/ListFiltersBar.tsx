"use client";

import { RefreshCw } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { adminToolbarIconBtnClass } from "@/lib/admin-ui";
import { panelInputClass, panelLabelClass } from "@/lib/panel-styles";

function withParam(
  pathname: string,
  current: URLSearchParams,
  key: "q" | "estado",
  value: string,
) {
  const p = new URLSearchParams(current.toString());
  if (value) p.set(key, value);
  else p.delete(key);
  const qs = p.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

/** Búsqueda y estado de un listado, guardados en la URL (`q` y `estado`). */
export function ListFiltersBar({
  initialQ,
  estado,
  options,
  placeholder,
}: {
  initialQ: string;
  estado?: string;
  /** El primero es el que no se escribe en la URL. Sin opciones, solo se busca. */
  options?: { value: string; label: string }[];
  placeholder: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlQ = searchParams.get("q") ?? "";
  const [q, setQ] = useState(initialQ);
  const [sentQ, setSentQ] = useState(initialQ);
  const [seenUrlQ, setSeenUrlQ] = useState(urlQ);
  // La búsqueda cambió por fuera (atrás, adelante). Si es la que se envió desde
  // aquí no se toca, para no borrar lo que se sigue escribiendo.
  if (seenUrlQ !== urlQ) {
    setSeenUrlQ(urlQ);
    if (urlQ !== sentQ) {
      setSentQ(urlQ);
      setQ(urlQ);
    }
  }

  useEffect(() => {
    const next = q.trim();
    if (next === urlQ) return;
    const t = setTimeout(() => {
      setSentQ(next);
      router.replace(withParam(pathname, searchParams, "q", next));
    }, 380);
    return () => clearTimeout(t);
  }, [q, urlQ, pathname, router, searchParams]);

  return (
    <div
      className={
        options
          ? "grid grid-cols-[minmax(0,1fr)_9.5rem] gap-2 sm:gap-3 md:grid-cols-[minmax(0,1fr)_14rem]"
          : undefined
      }
    >
      <label className="min-w-0">
        <span className={`${panelLabelClass} max-sm:sr-only`}>Buscar</span>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={placeholder}
          className={panelInputClass}
          autoComplete="off"
        />
      </label>
      {options ? (
        <label className="min-w-0">
          <span className={`${panelLabelClass} max-sm:sr-only`}>Estado</span>
          <select
            value={estado}
            onChange={(e) =>
              router.replace(
                withParam(
                  pathname,
                  searchParams,
                  "estado",
                  e.target.value === options[0].value ? "" : e.target.value,
                ),
              )
            }
            className={panelInputClass}
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      ) : null}
    </div>
  );
}

export function ListRefreshButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => router.refresh()}
      className={adminToolbarIconBtnClass}
      aria-label="Actualizar"
      title="Actualizar"
    >
      <RefreshCw className="size-4 shrink-0" strokeWidth={2.25} aria-hidden />
    </button>
  );
}
