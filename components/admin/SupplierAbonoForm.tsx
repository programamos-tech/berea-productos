"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { registerSupplierInvoicePaymentAction } from "@/app/actions/admin/suppliers";
import {
  ProductMoneyInput,
  productInputOnWhiteClass,
} from "@/components/admin/product-form-primitives";

function AbonoSubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-[var(--admin-coral)] bg-[var(--admin-coral)] py-2.5 text-sm font-medium text-white transition hover:border-[var(--admin-coral-hover)] hover:bg-[var(--admin-coral-hover)] disabled:pointer-events-none disabled:opacity-70"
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
      className="inline-flex border border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50 disabled:pointer-events-none disabled:opacity-70 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200 h-11 items-center justify-center rounded-lg px-4 text-[15px] transition-colors"
    >
      Cerrar
    </button>
  );
}

export function SupplierAbonoForm({
  invoiceId,
  supplierId,
  pendingCents,
}: {
  invoiceId: string;
  supplierId: string;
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
        className="inline-flex items-center justify-center rounded-lg border border-[var(--admin-coral)] bg-[var(--admin-coral)] px-4 text-[15px] font-medium text-white transition hover:border-[var(--admin-coral-hover)] hover:bg-[var(--admin-coral-hover)] h-11"
      >
        Registrar abono
      </button>
      {open ? (
        <div className="absolute right-0 z-30 mt-2 w-[min(100vw-2rem,22rem)] rounded-xl border border-zinc-200 bg-white p-4 shadow-lg shadow-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-900">
          <form action={registerSupplierInvoicePaymentAction} className="space-y-3">
            <input type="hidden" name="invoice_id" value={invoiceId} />
            <input type="hidden" name="supplier_id" value={supplierId} />
            <div>
              <label className="mb-1 block text-zinc-500 text-[15px]">
                Monto (COP)
              </label>
              <ProductMoneyInput
                name="amount_cents"
                value={amountCents}
                required
                onChange={(n) => setAmountCents(n > pendingCents ? pendingCents : n)}
              />
            </div>
            <div>
              <label className="mb-1 block text-zinc-500 text-[15px]">
                Método
              </label>
              <select
                name="payment_method"
                className={productInputOnWhiteClass}
                defaultValue="transferencia"
              >
                <option value="transferencia">Transferencia</option>
                <option value="efectivo">Efectivo</option>
                <option value="cheque">Cheque</option>
                <option value="otro">Otro</option>
              </select>
              <p className="mt-1.5 text-sm leading-snug text-zinc-500 dark:text-zinc-400">
                Efectivo: sale de la caja del día. Transferencia: no afecta billetes.
              </p>
            </div>
            <div>
              <label className="mb-1 block text-zinc-500 text-[15px]">
                Notas (opcional)
              </label>
              <input
                name="notes"
                type="text"
                className={productInputOnWhiteClass}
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
