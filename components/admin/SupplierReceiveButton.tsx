"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import { receiveSupplierOrderStockAction } from "@/app/actions/admin/suppliers";
import { PanelModal } from "@/components/admin/PanelModal";
import { QuantityStepper } from "@/components/admin/QuantityStepper";
import {
  panelErrorTextClass,
  panelLinkClass,
  panelMutedClass,
  panelPrimaryBtnClass,
  panelRowClass,
  panelSecondaryBtnClass,
  panelStrongClass,
} from "@/lib/panel-styles";

export type ReceivableLine = {
  id: string;
  name: string;
  remaining: number;
  isDefective: boolean;
};

type Props = { invoiceId: string; supplierId: string; lines: ReceivableLine[] };

function ReceiveModal({ invoiceId, supplierId, lines, onClose }: Props & { onClose: () => void }) {
  const [qty, setQty] = useState<Record<string, number | null>>(() =>
    Object.fromEntries(lines.map((line) => [line.id, line.isDefective ? 0 : line.remaining])),
  );
  const [state, dispatch, pending] = useActionState(receiveSupplierOrderStockAction, {
    error: null,
    saved: 0,
  });

  useEffect(() => {
    if (state.saved > 0) onClose();
  }, [state.saved, onClose]);

  const total = lines.reduce((sum, line) => sum + (qty[line.id] ?? 0), 0);
  const valid = lines.every((line) => (qty[line.id] ?? 0) <= line.remaining);
  const canSubmit = total > 0 && valid && !pending;

  function send(onlyMark: boolean) {
    const data = new FormData();
    data.set("invoice_id", invoiceId);
    data.set("supplier_id", supplierId);
    if (onlyMark) data.set("only_mark", "1");
    for (const line of lines) data.set(`receive_${line.id}`, String(qty[line.id] ?? 0));
    startTransition(() => dispatch(data));
  }

  return (
    <PanelModal
      title="¿Cuánto llegó?"
      onClose={pending ? () => {} : onClose}
      description={
        <p className={`mt-1 text-body ${panelMutedClass}`}>
          Se suma al inventario de esta sucursal.
        </p>
      }
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (canSubmit) send(false);
        }}
      >
        <ul role="list">
          {lines.map((line) => (
            <li
              key={line.id}
              className={`flex items-center justify-between gap-4 py-3 first:border-t-0 ${panelRowClass}`}
            >
              <div className="min-w-0">
                <p className={`line-clamp-2 break-words text-body ${panelStrongClass}`}>
                  {line.name}
                </p>
                <p className={`text-caption ${panelMutedClass}`}>
                  {line.isDefective ? "Marcado como malo · " : ""}
                  {line.remaining === 1 ? "Falta 1" : `Faltan ${line.remaining}`}
                </p>
              </div>
              <QuantityStepper
                value={qty[line.id] ?? null}
                max={line.remaining}
                label={line.name}
                onChange={(next) => setQty((prev) => ({ ...prev, [line.id]: next }))}
              />
            </li>
          ))}
        </ul>
        {state.error ? (
          <p role="alert" className={`mt-3 text-body ${panelErrorTextClass}`}>
            {state.error}
          </p>
        ) : null}
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={onClose}
            className={`${panelSecondaryBtnClass} px-4`}
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className={`${panelPrimaryBtnClass} h-11 flex-1`}
          >
            {pending
              ? "Sumando…"
              : total === 1
                ? "Sumar 1 unidad"
                : `Sumar ${total.toLocaleString("es-CO")} unidades`}
          </button>
        </div>
        <button
          type="button"
          disabled={pending}
          onClick={() => send(true)}
          className={`mt-3 min-h-11 w-full text-center text-body ${panelLinkClass}`}
        >
          Ya la sumé a mano: solo marcarla como recibida
        </button>
      </form>
    </PanelModal>
  );
}

/** Confirma lo que llegó de una orden y lo suma al inventario. */
export function SupplierReceiveButton({
  received,
  ...props
}: Props & { /** La orden ya figura como recibida. */ received: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={
          received
            ? `${panelSecondaryBtnClass} w-full`
            : `${panelPrimaryBtnClass} h-11 w-full`
        }
      >
        {received ? "Sumar lo que falta" : "Recibir productos"}
      </button>
      {open ? <ReceiveModal {...props} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
