"use client";

import { Minus, Plus } from "lucide-react";

const stepBtnClass =
  "inline-flex w-11 shrink-0 items-center justify-center text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-900 disabled:text-zinc-300 disabled:hover:bg-transparent dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 dark:disabled:text-zinc-600";

/** Cantidad con − y +, que también se puede escribir. `null` es el campo vacío. */
export function QuantityStepper({
  value,
  onChange,
  min = 0,
  max,
  label,
}: {
  value: number | null;
  onChange: (next: number | null) => void;
  min?: number;
  max: number;
  label: string;
}) {
  const invalid = value !== null && (value < min || value > max);
  return (
    <div
      className={`flex h-11 w-36 overflow-hidden rounded-lg border bg-white focus-within:ring-1 dark:bg-zinc-900 ${
        invalid
          ? "border-[var(--admin-loss)] focus-within:ring-[var(--admin-loss)]"
          : "border-zinc-300 focus-within:border-[var(--admin-coral)] focus-within:ring-[var(--admin-coral)] dark:border-zinc-700"
      }`}
    >
      <button
        type="button"
        className={stepBtnClass}
        aria-label={`Quitar una unidad de ${label}`}
        disabled={(value ?? 0) <= min}
        onClick={() => onChange(Math.min(max, (value ?? 0) - 1))}
      >
        <Minus className="size-4" strokeWidth={1.75} aria-hidden />
      </button>
      <input
        inputMode="numeric"
        autoComplete="off"
        aria-label={`Unidades de ${label}`}
        aria-invalid={invalid}
        value={value ?? ""}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, "").slice(0, 6);
          onChange(digits ? Number(digits) : null);
        }}
        onKeyDown={(e) => {
          // Enter solo termina de escribir; no envía el traslado.
          if (e.key !== "Enter") return;
          e.preventDefault();
          e.currentTarget.blur();
        }}
        className="w-full min-w-0 border-0 bg-transparent px-0 text-center text-field tabular-nums text-zinc-900 focus:outline-none dark:text-zinc-100"
      />
      <button
        type="button"
        className={stepBtnClass}
        aria-label={`Añadir una unidad de ${label}`}
        disabled={(value ?? 0) >= max}
        onClick={() => onChange(Math.max(min, (value ?? 0) + 1))}
      >
        <Plus className="size-4" strokeWidth={1.75} aria-hidden />
      </button>
    </div>
  );
}
