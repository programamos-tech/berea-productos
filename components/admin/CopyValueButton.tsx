"use client";

import { useEffect, useState } from "react";
import { panelSecondaryBtnClass } from "@/lib/panel-styles";

/** Copia un dato y lo confirma en el mismo botón. */
export function CopyValueButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <button
      type="button"
      aria-label={`Copiar ${label.toLowerCase()}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
        } catch {
          // Sin permiso para copiar: el número queda a la vista y se puede seleccionar.
        }
      }}
      className={`${panelSecondaryBtnClass} min-w-24 px-4`}
    >
      <span aria-live="polite">{copied ? "Copiado" : "Copiar"}</span>
    </button>
  );
}
