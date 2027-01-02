"use client";

import { startTransition, useActionState, useState } from "react";
import { addSupplierInvoiceLinesAction } from "@/app/actions/admin/suppliers";
import {
  SupplierLinesEditor,
  supplierDraftPayload,
  supplierDraftReady,
  supplierDraftTotals,
  type SupplierLineDraft,
} from "@/components/admin/SupplierLinesEditor";
import { formatCop } from "@/lib/money";
import {
  panelErrorTextClass,
  panelPrimaryBtnClass,
  panelRowClass,
  panelSecondaryBtnClass,
  panelStrongClass,
} from "@/lib/panel-styles";

/** Suma productos a una orden que ya existe; su total se vuelve a calcular. */
export function SupplierOrderAddProducts({
  invoiceId,
  supplierId,
}: {
  invoiceId: string;
  supplierId: string;
}) {
  const [open, setOpen] = useState(false);
  const [lines, setLines] = useState<SupplierLineDraft[]>([]);
  const [state, dispatch, pending] = useActionState(addSupplierInvoiceLinesAction, {
    error: null,
  });
  const canSubmit = supplierDraftReady(lines) && !pending;

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`${panelSecondaryBtnClass} mt-4 px-4`}
      >
        Agregar productos
      </button>
    );
  }

  return (
    <form
      className={`mt-4 pt-6 ${panelRowClass}`}
      action={dispatch}
      onSubmit={(event) => {
        event.preventDefault();
        if (!canSubmit) return;
        const data = new FormData(event.currentTarget);
        startTransition(() => dispatch(data));
      }}
    >
      <input type="hidden" name="invoice_id" value={invoiceId} />
      <input type="hidden" name="supplier_id" value={supplierId} />
      <input type="hidden" name="payload" value={supplierDraftPayload(lines)} />
      <h2 className={`mb-3 text-heading font-medium ${panelStrongClass}`}>Agregar productos</h2>
      <SupplierLinesEditor id="orden-agregar" lines={lines} onChange={setLines} />
      {state.error ? (
        <p role="alert" className={`mt-3 text-body ${panelErrorTextClass}`}>
          {state.error}
        </p>
      ) : null}
      <div className="mt-4 flex justify-end gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            setOpen(false);
            setLines([]);
          }}
          className={`${panelSecondaryBtnClass} px-4`}
        >
          Cancelar
        </button>
        <button type="submit" disabled={!canSubmit} className={`${panelPrimaryBtnClass} h-11`}>
          {pending
            ? "Guardando…"
            : lines.length > 0
              ? `Sumar ${formatCop(supplierDraftTotals(lines).gross)}`
              : "Sumar a la orden"}
        </button>
      </div>
    </form>
  );
}
