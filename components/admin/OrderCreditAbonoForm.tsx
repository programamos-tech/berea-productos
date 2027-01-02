"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { registerOrderCreditPaymentAction } from "@/app/actions/admin/order-credit";
import { ProductMoneyInput } from "@/components/admin/product-form-primitives";
import {
  panelInputClass,
  panelLabelClass,
  panelMutedClass,
  panelPrimaryBtnClass,
  panelSecondaryBtnClass
} from "@/lib/panel-styles";

function AbonoSubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={`${panelPrimaryBtnClass} h-11 flex-1 gap-2 !text-[15px]`}
    >
      {pending ? (
        <>
          <Loader2 className="size-4 shrink-0 animate-spin" strokeWidth={2.25} aria-hidden />
          Guardando…
        </>
      ) : (
        "Guardar abono"
      )}
    </button>
  );
}

function AbonoCloseButton({ onClose }: { onClose: () => void }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={onClose}
      className={`${panelSecondaryBtnClass} px-4`}
    >
      Cerrar
    </button>
  );
}

export function OrderCreditAbonoForm({
  orderId,
  pendingCents,
}: {
  orderId: string;
  pendingCents: number;
}) {
  const [open, setOpen] = useState(false);
  const [amountCents, setAmountCents] = useState(0);

  if (pendingCents <= 0) return null;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setAmountCents(0);
        }}
        className={`${panelPrimaryBtnClass} h-11 !text-[15px]`}
      >
        Registrar abono
      </button>
      {open ? (
        <div className="absolute right-0 z-30 mt-2 w-[min(100vw-2rem,22rem)] rounded-xl border border-zinc-200 bg-white p-5 shadow-lg shadow-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-900 dark:shadow-black/40">
          <form action={registerOrderCreditPaymentAction} className="space-y-4">
            <input type="hidden" name="order_id" value={orderId} />
            <div>
              <label className={panelLabelClass}>
                Monto (COP)
              </label>
              <ProductMoneyInput
                panel
                ariaLabel="Monto del abono"
                name="amount_cents"
                value={amountCents}
                required
                onChange={(n) =>
                  setAmountCents(n > pendingCents ? pendingCents : n)
                }
              />
            </div>
            <div>
              <label className={panelLabelClass}>
                Método
              </label>
              <select
                name="payment_method"
                className={panelInputClass}
                defaultValue="cash"
              >
                <option value="cash">Efectivo</option>
                <option value="transfer">Transferencia</option>
              </select>
              <p className={`mt-1.5 text-sm ${panelMutedClass}`}>
                Efectivo: entra a la caja del día. Transferencia: no mueve
                billetes.
              </p>
            </div>
            <div>
              <label className={panelLabelClass}>
                Notas (opcional)
              </label>
              <input
                name="notes"
                type="text"
                className={panelInputClass}
                placeholder="Referencia banco…"
              />
            </div>
            <div className="flex gap-2 pt-1">
              <AbonoSubmitButton />
              <AbonoCloseButton onClose={() => setOpen(false)} />
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
