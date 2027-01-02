"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cancelSupplierInvoiceAction } from "@/app/actions/admin/suppliers";
import { PanelModal } from "@/components/admin/PanelModal";
import {
  panelErrorTextClass,
  panelMutedClass,
  panelSecondaryBtnClass,
} from "@/lib/panel-styles";

export function SupplierCancelOrderButton({
  invoiceId,
  supplierId,
  hasReceived,
}: {
  invoiceId: string;
  supplierId: string;
  hasReceived: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function cancel() {
    setPending(true);
    setFailed(false);
    try {
      const res = await cancelSupplierInvoiceAction(invoiceId, supplierId);
      if (res.ok) {
        setOpen(false);
        router.refresh();
      } else {
        setFailed(true);
      }
    } catch {
      setFailed(true);
    }
    setPending(false);
  }

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={`inline-flex min-h-11 items-center text-body transition-colors hover:text-[var(--admin-loss)] dark:hover:text-[var(--admin-loss-dark)] ${panelMutedClass}`}
      >
        Anular orden
      </button>
      {open ? (
        <PanelModal
          title="¿Anular esta orden?"
          onClose={pending ? () => {} : () => setOpen(false)}
          description={
            <p className={`mt-1 text-body ${panelMutedClass}`}>
              Deja de contar como deuda, y sus abonos salen de los egresos y de la
              caja. No se puede deshacer.
              {hasReceived ? " Lo que ya sumaste al inventario se queda." : ""}
            </p>
          }
        >
          {failed ? (
            <p role="alert" className={`text-body ${panelErrorTextClass}`}>
              No se pudo anular. Inténtalo otra vez.
            </p>
          ) : null}
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => setOpen(false)}
              className={`${panelSecondaryBtnClass} px-4`}
            >
              Volver
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => void cancel()}
              className="inline-flex h-11 items-center justify-center rounded-lg bg-[#b3434a] px-4 text-body font-medium text-white transition-colors hover:bg-[#9c383f] disabled:opacity-50"
            >
              {pending ? "Anulando…" : "Sí, anular"}
            </button>
          </div>
        </PanelModal>
      ) : null}
    </>
  );
}
