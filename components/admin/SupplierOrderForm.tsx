"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { createSupplierInvoiceAction } from "@/app/actions/admin/suppliers";
import {
  SupplierLinesEditor,
  supplierDraftPayload,
  supplierDraftReady,
  supplierDraftTotals,
  type SupplierLineDraft,
} from "@/components/admin/SupplierLinesEditor";
import { AdminDateInput } from "@/components/admin/product-form-primitives";
import { formatCop } from "@/lib/money";
import {
  panelErrorTextClass,
  panelInputClass,
  panelLabelClass,
  panelLinkClass,
  panelMutedClass,
  panelPrimaryBtnClass,
  panelRowClass,
  panelStrongClass,
  panelTextareaClass,
} from "@/lib/panel-styles";

/** Nueva orden de compra a crédito. */
export function SupplierOrderForm({
  suppliers,
  initialSupplierId,
  today,
}: {
  suppliers: { id: string; name: string }[];
  initialSupplierId: string;
  today: string;
}) {
  const [state, dispatch, pending] = useActionState(createSupplierInvoiceAction, {
    error: null,
  });
  const [supplierId, setSupplierId] = useState(initialSupplierId);
  const [issueDate, setIssueDate] = useState(today);
  const [lines, setLines] = useState<SupplierLineDraft[]>([]);
  const totals = supplierDraftTotals(lines);
  const units = lines.reduce((sum, line) => sum + (line.quantity ?? 0), 0);
  const canSubmit = Boolean(supplierId) && supplierDraftReady(lines) && !pending;

  return (
    <form
      className={`grid pt-6 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start lg:gap-10 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-14 ${panelRowClass}`}
      action={dispatch}
      onSubmit={(event) => {
        // Así no se pierde la orden cuando el servidor devuelve un error.
        event.preventDefault();
        if (!canSubmit) return;
        const data = new FormData(event.currentTarget);
        startTransition(() => dispatch(data));
      }}
    >
      <input type="hidden" name="payload" value={supplierDraftPayload(lines)} />

      <div className="min-w-0">
        <section className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="orden-proveedor" className={panelLabelClass}>
              Proveedor
            </label>
            <select
              id="orden-proveedor"
              name="supplier_id"
              value={supplierId}
              onChange={(event) => setSupplierId(event.target.value)}
              className={panelInputClass}
            >
              {supplierId ? null : <option value="">Elige un proveedor</option>}
              {suppliers.map((supplier) => (
                <option key={supplier.id} value={supplier.id}>
                  {supplier.name}
                </option>
              ))}
            </select>
            <Link
              href="/admin/proveedores/nuevo?para=orden"
              className={`mt-1 inline-flex min-h-9 items-center text-caption ${panelLinkClass}`}
            >
              Crear otro proveedor
            </Link>
          </div>
          <div>
            <label htmlFor="orden-fecha" className={panelLabelClass}>
              Fecha
            </label>
            <AdminDateInput
              id="orden-fecha"
              name="issue_date"
              value={issueDate}
              onChange={setIssueDate}
              required
            />
          </div>
        </section>

        <section className={`mt-5 pt-6 ${panelRowClass}`}>
          <h2 className={`mb-3 text-heading font-medium ${panelStrongClass}`}>Productos</h2>
          <SupplierLinesEditor id="orden-buscar" lines={lines} onChange={setLines} />
        </section>
      </div>

      <aside
        className={`min-w-0 pt-6 lg:sticky lg:top-24 lg:border-t-0 lg:pt-0 ${panelRowClass}`}
      >
        <p className={`text-body ${panelMutedClass}`}>Total de la orden</p>
        <p
          aria-live="polite"
          className={`mt-1 text-title font-medium tabular-nums ${panelStrongClass}`}
        >
          {formatCop(totals.gross)}
        </p>
        <dl className={`mt-3 space-y-1.5 text-body ${panelMutedClass}`}>
          {[
            ["Sin IVA", formatCop(totals.net)],
            ["IVA", formatCop(totals.vat)],
            ["Unidades", units.toLocaleString("es-CO")],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4">
              <dt>{label}</dt>
              <dd className={`tabular-nums ${panelStrongClass}`}>{value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-5">
          <label htmlFor="orden-nota" className={panelLabelClass}>
            Nota
          </label>
          <textarea
            id="orden-nota"
            name="notes"
            rows={2}
            placeholder="Opcional. Ej. factura 1024"
            className={panelTextareaClass}
          />
        </div>

        {state.error ? (
          <p role="alert" className={`mt-4 text-body ${panelErrorTextClass}`}>
            {state.error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={!canSubmit}
          className={`${panelPrimaryBtnClass} mt-5 h-12 w-full`}
        >
          {pending ? "Creando…" : "Crear orden"}
        </button>
        <p className={`mt-3 text-caption ${panelMutedClass}`}>
          Queda como deuda con el proveedor. El inventario sube cuando confirmes que
          llegó.
        </p>
      </aside>
    </form>
  );
}
