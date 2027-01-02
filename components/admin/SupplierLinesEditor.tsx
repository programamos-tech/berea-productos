"use client";

import { Trash2 } from "lucide-react";
import {
  ProductSearchPicker,
  type ProductSearchHit,
} from "@/components/admin/ProductSearchPicker";
import { ProductMoneyInput } from "@/components/admin/product-form-primitives";
import { QuantityStepper } from "@/components/admin/QuantityStepper";
import { formatCop } from "@/lib/money";
import {
  panelInputClass,
  panelLabelClass,
  panelMutedClass,
  panelRowClass,
  panelStrongClass,
} from "@/lib/panel-styles";
import {
  DEFAULT_SUPPLIER_VAT_BPS,
  supplierLineGrossCents,
  supplierLineNetCents,
} from "@/lib/supplier-invoices";

export type SupplierLineDraft = {
  id: string;
  name: string;
  reference: string | null;
  quantity: number | null;
  /** Costo de una unidad, sin IVA. */
  unitCents: number;
  vatBps: number;
};

const MAX_UNITS = 100_000;
const VAT_OPTIONS = [
  { value: 1900, label: "19 %" },
  { value: 800, label: "8 %" },
  { value: 500, label: "5 %" },
  { value: 0, label: "Sin IVA" },
];

export function supplierDraftTotals(lines: SupplierLineDraft[]) {
  let net = 0;
  let gross = 0;
  for (const line of lines) {
    const lineNet = supplierLineNetCents(line.quantity ?? 0, line.unitCents);
    net += lineNet;
    gross += supplierLineGrossCents(lineNet, line.vatBps);
  }
  return { net, vat: gross - net, gross };
}

export function supplierDraftReady(lines: SupplierLineDraft[]): boolean {
  return (
    lines.length > 0 &&
    lines.every(
      (line) => (line.quantity ?? 0) >= 1 && (line.quantity ?? 0) <= MAX_UNITS && line.unitCents > 0,
    )
  );
}

export function supplierDraftPayload(lines: SupplierLineDraft[]): string {
  return JSON.stringify({
    lines: lines.map((line) => ({
      productId: line.id,
      productName: line.name,
      quantity: line.quantity ?? 0,
      unitPriceCents: line.unitCents,
      vatRateBps: line.vatBps,
    })),
  });
}

/** Productos de una orden de compra, con cantidad, costo e IVA. */
export function SupplierLinesEditor({
  id,
  lines,
  onChange,
}: {
  id: string;
  lines: SupplierLineDraft[];
  onChange: (next: SupplierLineDraft[]) => void;
}) {
  const patch = (lineId: string, change: Partial<SupplierLineDraft>) =>
    onChange(lines.map((line) => (line.id === lineId ? { ...line, ...change } : line)));

  function add(hit: ProductSearchHit) {
    onChange([
      ...lines,
      {
        id: hit.id,
        name: hit.name,
        reference: hit.reference,
        quantity: 1,
        unitCents: Math.max(0, Math.floor(Number(hit.cost_cents ?? 0))),
        vatBps: hit.has_vat === false ? 0 : DEFAULT_SUPPLIER_VAT_BPS,
      },
    ]);
  }

  return (
    <>
      <ProductSearchPicker id={id} addedIds={lines.map((line) => line.id)} onPick={add} />
      {lines.length === 0 ? (
        <p className={`py-10 text-center text-body ${panelMutedClass}`}>
          Busca y agrega lo que vas a comprar.
        </p>
      ) : (
        <ul role="list" className="mt-3">
          {lines.map((line) => (
            <li key={line.id} className={`py-4 first:border-t-0 ${panelRowClass}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className={`break-words text-body font-medium ${panelStrongClass}`}>
                    {line.name}
                  </p>
                  {line.reference ? (
                    <p className={`text-caption ${panelMutedClass}`}>{line.reference}</p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => onChange(lines.filter((item) => item.id !== line.id))}
                  className="-mr-2 -mt-2 inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                  aria-label={`Quitar ${line.name}`}
                >
                  <Trash2 className="size-4" strokeWidth={1.75} aria-hidden />
                </button>
              </div>
              <div className="mt-2 flex flex-wrap items-end gap-3">
                <div>
                  <p className={panelLabelClass}>Cantidad</p>
                  <QuantityStepper
                    value={line.quantity}
                    min={1}
                    max={MAX_UNITS}
                    label={line.name}
                    onChange={(quantity) => patch(line.id, { quantity })}
                  />
                </div>
                <div className="w-40">
                  <p className={panelLabelClass}>Costo sin IVA</p>
                  <ProductMoneyInput
                    name=""
                    ariaLabel={`Costo de ${line.name}, sin IVA`}
                    value={line.unitCents}
                    onChange={(unitCents) => patch(line.id, { unitCents })}
                  />
                </div>
                <label className="w-28">
                  <span className={panelLabelClass}>IVA</span>
                  <select
                    value={line.vatBps}
                    onChange={(event) => patch(line.id, { vatBps: Number(event.target.value) })}
                    className={panelInputClass}
                  >
                    {VAT_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <p
                  className={`ml-auto flex h-11 items-center text-body font-medium tabular-nums ${panelStrongClass}`}
                >
                  {formatCop(supplierDraftTotals([line]).gross)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
