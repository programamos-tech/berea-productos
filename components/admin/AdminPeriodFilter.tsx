"use client";

import { useState } from "react";
import { AdminDateInput } from "@/components/admin/product-form-primitives";
import { panelInputClass } from "@/lib/panel-styles";

type Range = { from: string; to: string };

function shiftDays(ymd: string, days: number): string {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Período de un listado. Escribe las mismas fechas `from` y `to` de siempre;
 * «Elegir fechas» abre los dos calendarios.
 */
export function AdminPeriodFilter({
  today,
  from,
  to,
  onChange,
  className = "",
}: {
  /** Día de hoy en la hora de la tienda (AAAA-MM-DD). */
  today: string;
  from: string;
  to: string;
  onChange: (next: Partial<Range>) => void;
  className?: string;
}) {
  const [picking, setPicking] = useState(false);
  const yesterday = shiftDays(today, -1);
  const presets: { id: string; label: string; range: Range }[] = [
    { id: "all", label: "Todas las fechas", range: { from: "", to: "" } },
    { id: "today", label: "Hoy", range: { from: today, to: today } },
    { id: "yesterday", label: "Ayer", range: { from: yesterday, to: yesterday } },
    {
      id: "week",
      label: "Últimos 7 días",
      range: { from: shiftDays(today, -6), to: today },
    },
    {
      id: "month",
      label: "Este mes",
      range: { from: `${today.slice(0, 8)}01`, to: today },
    },
  ];
  const match = presets.find((p) => p.range.from === from && p.range.to === to);
  const value = picking || !match ? "custom" : match.id;

  return (
    <>
      <select
        value={value}
        onChange={(e) => {
          const preset = presets.find((p) => p.id === e.target.value);
          setPicking(!preset);
          if (preset) onChange(preset.range);
        }}
        className={`${panelInputClass} ${className}`}
        aria-label="Filtrar por fecha"
      >
        {presets.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label}
          </option>
        ))}
        <option value="custom">Elegir fechas</option>
      </select>
      {value === "custom" ? (
        <div className="order-last col-span-2 grid grid-cols-2 gap-2 lg:w-full lg:max-w-md">
          <AdminDateInput
            name="from"
            value={from}
            allowEmpty
            emptyLabel="Desde"
            className={panelInputClass}
            onChange={(next) => onChange({ from: next })}
          />
          <AdminDateInput
            name="to"
            value={to}
            allowEmpty
            emptyLabel="Hasta"
            className={panelInputClass}
            onChange={(next) => onChange({ to: next })}
          />
        </div>
      ) : null}
    </>
  );
}
