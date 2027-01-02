"use client";

import { useState, type KeyboardEvent } from "react";
import type { ReportHourRow } from "@/lib/admin-report-extras";
import {
  panelMutedClass,
  panelSectionTitleClass,
  panelStrongClass,
} from "@/lib/panel-styles";

const DAY_SHORT = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const DAY_LONG = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

/** De menos a más; en oscuro el tono sube hacia el claro. */
const STEPS = [
  "bg-[#e5defc] dark:bg-[#2e2647]",
  "bg-[#cfc2f8] dark:bg-[#43366b]",
  "bg-[#b79cf6] dark:bg-[#5b4a8f]",
  "bg-[#9a78ec] dark:bg-[#7a5fc4]",
  "bg-[#7a4fe0] dark:bg-[#9a78ec]",
  "bg-[#5530b0] dark:bg-[#cfc2f8]",
];
const EMPTY = "bg-zinc-100 dark:bg-zinc-900";

function stepClass(count: number, max: number): string {
  if (count <= 0) return EMPTY;
  return STEPS[Math.min(STEPS.length - 1, Math.ceil((count / max) * STEPS.length) - 1)];
}

function hourLabel(hour: number): string {
  const h = hour % 12 === 0 ? 12 : hour % 12;
  return `${h} ${hour < 12 ? "a. m." : "p. m."}`;
}

function salesLabel(count: number): string {
  return `${count.toLocaleString("es-CO")} ${count === 1 ? "venta" : "ventas"}`;
}

/** Ventas por día de la semana y hora. Al tocar una casilla se lee su cantidad. */
export function ReportHoursHeatmap({ rows }: { rows: ReportHourRow[] }) {
  const [picked, setPicked] = useState<[number, number] | null>(null);

  let best: [number, number] = [0, 0];
  let first = 23;
  let last = 0;
  let max = 0;
  rows.forEach((row, r) =>
    row.counts.forEach((count, hour) => {
      if (count <= 0) return;
      first = Math.min(first, hour);
      last = Math.max(last, hour);
      if (count > max) {
        max = count;
        best = [r, hour];
      }
    }),
  );

  if (max === 0) {
    return (
      <section>
        <h2 className={panelSectionTitleClass}>Horas fuertes</h2>
        <p className={`mt-2 text-body ${panelMutedClass}`}>
          Cuando haya ventas, verás a qué horas vendes más.
        </p>
      </section>
    );
  }

  const hours = Array.from({ length: last - first + 1 }, (_, i) => first + i);
  const [row, hour] =
    picked && picked[0] < rows.length && picked[1] >= first && picked[1] <= last
      ? picked
      : best;
  const isBest = row === best[0] && hour === best[1];

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const move = {
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
    }[event.key];
    if (!move) return;
    event.preventDefault();
    const next: [number, number] = [
      Math.min(rows.length - 1, Math.max(0, row + move[0])),
      Math.min(last, Math.max(first, hour + move[1])),
    ];
    setPicked(next);
    event.currentTarget
      .querySelector<HTMLButtonElement>(`[data-cell="${next[0]}-${next[1]}"]`)
      ?.focus();
  }

  return (
    <section>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className={panelSectionTitleClass}>Horas fuertes</h2>
        <p aria-live="polite" className={`text-body ${panelMutedClass}`}>
          {isBest ? "Cuando más vendes: " : ""}
          <span className={`font-medium ${panelStrongClass}`}>
            {isBest ? DAY_LONG[rows[row].weekday].toLowerCase() : DAY_LONG[rows[row].weekday]},{" "}
            {hourLabel(hour)}
          </span>{" "}
          · {salesLabel(rows[row].counts[hour])}
        </p>
      </div>

      <div
        role="group"
        aria-label="Ventas por día y hora"
        onKeyDown={onKeyDown}
        className="mt-5 grid gap-[3px]"
        style={{
          gridTemplateColumns: `2.25rem repeat(${hours.length}, minmax(0, 1fr))`,
        }}
      >
        {rows.map((r, ri) => (
          <div key={r.weekday} className="contents">
            <span className={`flex items-center text-caption ${panelMutedClass}`}>
              {DAY_SHORT[r.weekday]}
            </span>
            {hours.map((h) => {
              const active = ri === row && h === hour;
              return (
                <button
                  key={h}
                  type="button"
                  data-cell={`${ri}-${h}`}
                  tabIndex={active ? 0 : -1}
                  aria-pressed={active}
                  aria-label={`${DAY_LONG[r.weekday]}, ${hourLabel(h)}: ${salesLabel(r.counts[h])}`}
                  onClick={() => setPicked([ri, h])}
                  className={`h-9 rounded-[5px] outline-none ${stepClass(r.counts[h], max)} ${
                    active
                      ? "ring-2 ring-zinc-900 ring-offset-1 dark:ring-white dark:ring-offset-zinc-950"
                      : "focus-visible:ring-2 focus-visible:ring-[var(--admin-coral)]"
                  }`}
                />
              );
            })}
          </div>
        ))}
        <span aria-hidden />
        {hours.map((h, i) => (
          <span
            key={h}
            aria-hidden
            className={`relative h-6 text-caption ${panelMutedClass}`}
          >
            <span
              className={`absolute top-1 whitespace-nowrap md:left-1/2 md:right-auto md:-translate-x-1/2 ${
                i > 0 && i === hours.length - 1
                  ? "right-0"
                  : "left-1/2 -translate-x-1/2"
              } ${i % 3 === 0 ? "" : "max-md:hidden"}`}
            >
              {h % 12 === 0 ? 12 : h % 12}
              {h < 12 ? " am" : " pm"}
            </span>
          </span>
        ))}
      </div>

      <div className={`mt-3 flex items-center gap-2 text-caption ${panelMutedClass}`} aria-hidden>
        Menos
        <span className="flex gap-[2px]">
          {STEPS.map((step) => (
            <span key={step} className={`h-3 w-5 rounded-[3px] ${step}`} />
          ))}
        </span>
        Más ventas
      </div>
    </section>
  );
}
