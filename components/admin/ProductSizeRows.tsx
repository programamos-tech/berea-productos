"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import {
  panelInputClass,
  panelLabelClass,
  panelSecondaryBtnClass,
} from "@/lib/panel-styles";
import { SIZE_UNITS, type SizeUnit } from "@/lib/product-size-options";

export type SizeRowState = { value: string; unit: SizeUnit };

type Props = {
  initialRows: SizeRowState[];
};

export const productRowRemoveBtnClass =
  "inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100";

export function ProductSizeRows({ initialRows }: Props) {
  const nextId = useRef(initialRows.length);
  const [rows, setRows] = useState(() =>
    initialRows
      .map((row, id) => ({ ...row, id }))
      .filter((row) => row.value.trim()),
  );

  const patch = (id: number, next: Partial<SizeRowState>) =>
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...next } : r)));

  return (
    <div>
      <span className={panelLabelClass}>Tamaños</span>
      {rows.length > 0 ? (
        <div className="mb-2 space-y-2">
          {rows.map((row) => (
            <div key={row.id} className="flex max-w-sm gap-2">
              <input
                name="size_option_value"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={row.value}
                onChange={(e) => patch(row.id, { value: e.target.value })}
                placeholder="250"
                aria-label="Tamaño"
                className={panelInputClass}
              />
              <select
                name="size_option_unit"
                value={row.unit}
                onChange={(e) =>
                  patch(row.id, { unit: e.target.value as SizeUnit })
                }
                aria-label="Unidad del tamaño"
                className={panelInputClass}
              >
                {SIZE_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() =>
                  setRows((prev) => prev.filter((r) => r.id !== row.id))
                }
                className={productRowRemoveBtnClass}
                aria-label="Quitar tamaño"
              >
                <Trash2 className="size-4" strokeWidth={1.75} aria-hidden />
              </button>
            </div>
          ))}
        </div>
      ) : null}
      <button
        type="button"
        onClick={() => {
          const id = nextId.current++;
          setRows((prev) => [...prev, { id, value: "", unit: "ml" }]);
        }}
        className={`${panelSecondaryBtnClass} gap-2 px-4`}
      >
        <Plus className="size-4" strokeWidth={1.75} aria-hidden />
        Añadir tamaño
      </button>
    </div>
  );
}
