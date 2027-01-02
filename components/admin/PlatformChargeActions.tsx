"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useCallback, useEffect, useState } from "react";
import {
  logWhatsappReminderAction,
  payPlatformChargeAction,
  undoPlatformPaymentAction,
  voidPlatformChargeAction,
} from "@/app/actions/admin/platform-billing";
import { PlatformReceiptButton } from "@/components/admin/PlatformReceiptButton";
import { PanelModal } from "@/components/admin/PanelModal";
import { AdminDateInput } from "@/components/admin/product-form-primitives";
import { WhatsAppIcon } from "@/components/brand/WhatsAppIcon";
import { formatCop } from "@/lib/money";
import {
  panelErrorTextClass,
  panelInputClass,
  panelLabelClass,
  panelLinkClass,
  panelMutedClass,
  panelPrimaryBtnClass,
  panelSecondaryBtnClass,
  panelStrongClass,
} from "@/lib/panel-styles";
import {
  CHARGE_METHODS,
  monthTitle,
  reminderText,
  whatsappDigits,
  type BillingContact,
  type ChargeMethod,
  type PlatformCharge,
} from "@/lib/platform-billing";

type Dialog = { kind: "pay" | "void" | "undo"; charge: PlatformCharge };

function PayModal({
  charge,
  contact,
  today,
  onClose,
}: {
  charge: PlatformCharge;
  contact: BillingContact;
  today: string;
  onClose: () => void;
}) {
  const [paidOn, setPaidOn] = useState(today);
  const [method, setMethod] = useState<ChargeMethod>("transfer");
  const [state, dispatch, pending] = useActionState(payPlatformChargeAction, {
    error: null,
    saved: 0,
  });
  useEffect(() => {
    if (state.saved > 0) onClose();
  }, [state.saved, onClose]);

  return (
    <PanelModal
      title="Registrar pago"
      onClose={pending ? () => {} : onClose}
      description={
        <p className={`mt-1 text-body ${panelMutedClass}`}>
          {contact.tradeName} · {monthTitle(charge.month)} ·{" "}
          <span className={panelStrongClass}>{formatCop(charge.amountCents)}</span>
        </p>
      }
    >
      <form
        action={dispatch}
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          startTransition(() => dispatch(data));
        }}
      >
        <input type="hidden" name="charge_id" value={charge.id} />
        <input type="hidden" name="method" value={method} />
        <label htmlFor="pago-fecha" className={panelLabelClass}>
          ¿Cuándo pagó?
        </label>
        <AdminDateInput
          id="pago-fecha"
          name="paid_on"
          value={paidOn}
          onChange={setPaidOn}
          required
        />
        <div className="mt-5 grid grid-cols-3 gap-2" role="group" aria-label="Medio de pago">
          {CHARGE_METHODS.map((option) => {
            const active = option.id === method;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => setMethod(option.id)}
                className={`min-h-11 rounded-lg border px-2 text-body transition-colors ${panelStrongClass} ${
                  active
                    ? "border-[var(--admin-coral)] bg-[var(--admin-coral-mist)] font-medium dark:bg-zinc-800"
                    : "border-zinc-200 hover:border-zinc-300 dark:border-zinc-700 dark:hover:border-zinc-600"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
        <label htmlFor="pago-nota" className={`mt-5 ${panelLabelClass}`}>
          Nota (opcional)
        </label>
        <input
          id="pago-nota"
          name="note"
          autoComplete="off"
          placeholder="Ej. Nequi, comprobante 4821"
          className={panelInputClass}
        />
        {state.error ? (
          <p role="alert" className={`mt-3 text-body ${panelErrorTextClass}`}>
            {state.error}
          </p>
        ) : null}
        <div className="mt-6 flex gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={onClose}
            className={`${panelSecondaryBtnClass} px-4`}
          >
            Cancelar
          </button>
          <button type="submit" disabled={pending} className={`${panelPrimaryBtnClass} h-11 flex-1`}>
            {pending ? "Guardando…" : "Guardar pago"}
          </button>
        </div>
      </form>
    </PanelModal>
  );
}

function ConfirmModal({ dialog, onClose }: { dialog: Dialog; onClose: () => void }) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const isVoid = dialog.kind === "void";
  const ready = !isVoid || reason.trim().length > 0;

  async function submit() {
    if (!ready || pending) return;
    setPending(true);
    setFailed(false);
    try {
      const res = isVoid
        ? await voidPlatformChargeAction(dialog.charge.id, reason)
        : await undoPlatformPaymentAction(dialog.charge.id);
      if (res.ok) {
        onClose();
        router.refresh();
        return;
      }
    } catch {
      // Se avisa abajo.
    }
    setFailed(true);
    setPending(false);
  }

  return (
    <PanelModal
      title={`${isVoid ? "¿Anular el cobro" : "¿Deshacer el pago"} de ${monthTitle(dialog.charge.month).toLowerCase()}?`}
      onClose={pending ? () => {} : onClose}
      description={
        <p className={`mt-1 text-body ${panelMutedClass}`}>
          {isVoid
            ? "Ese mes ya no se cobra ni envía avisos. Los demás meses siguen igual."
            : "El cobro vuelve a quedar por pagar."}
        </p>
      }
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        {isVoid ? (
          <>
            <label htmlFor="cobro-motivo" className={panelLabelClass}>
              Motivo
            </label>
            <input
              id="cobro-motivo"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              autoComplete="off"
              placeholder="Ej. Mes de cortesía"
              className={panelInputClass}
            />
          </>
        ) : null}
        {failed ? (
          <p role="alert" className={`mt-3 text-body ${panelErrorTextClass}`}>
            No se pudo. Actualiza la página e inténtalo otra vez.
          </p>
        ) : null}
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={onClose}
            className={`${panelSecondaryBtnClass} px-4`}
          >
            Volver
          </button>
          <button
            type="submit"
            disabled={!ready || pending}
            className="inline-flex h-11 items-center justify-center rounded-lg bg-[#b3434a] px-4 text-body font-medium text-white transition-colors hover:bg-[#9c383f] disabled:opacity-50"
          >
            {pending ? "Un momento…" : isVoid ? "Sí, anular" : "Sí, deshacer"}
          </button>
        </div>
      </form>
    </PanelModal>
  );
}

/** Lo que se puede hacer con un cobro: recordarlo, registrar el pago, anularlo o deshacerlo. */
export function PlatformChargeActions({
  charge,
  contact,
  today,
  canVoid = false,
}: {
  charge: PlatformCharge;
  contact: BillingContact;
  today: string;
  /** Muestra «Anular». */
  canVoid?: boolean;
}) {
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = useCallback(() => setDialog(null), []);
  const owes = charge.status === "overdue" || charge.status === "pending";
  const number = whatsappDigits(contact.phone);
  const textBtn = `min-h-11 px-1 text-body transition-colors hover:text-zinc-900 dark:hover:text-zinc-100 ${panelMutedClass}`;

  return (
    <div className="flex items-center gap-2 md:justify-end">
      {charge.status === "review" && charge.receipt ? (
        <PlatformReceiptButton
          receiptId={charge.receipt.id}
          title={contact.tradeName}
        />
      ) : owes ? (
        <>
          {canVoid ? (
            <button type="button" onClick={() => setDialog({ kind: "void", charge })} className={textBtn}>
              Anular
            </button>
          ) : null}
          {number ? (
            <a
              href={`https://wa.me/${number}?text=${encodeURIComponent(reminderText(contact, charge, today))}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => void logWhatsappReminderAction(charge.id)}
              className={`${panelSecondaryBtnClass} gap-2 px-3.5 max-md:flex-1`}
            >
              <WhatsAppIcon className="size-4" />
              Recordar
            </a>
          ) : (
            <Link
              href={`/admin/cuentas/${contact.tenantId}/editar`}
              className={`inline-flex min-h-11 items-center whitespace-nowrap px-1 text-body ${panelLinkClass}`}
            >
              Agregar WhatsApp
            </Link>
          )}
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setDialog({ kind: "pay", charge })}
            className={`${panelPrimaryBtnClass} h-11 whitespace-nowrap !px-4 !text-[15px] max-md:flex-1`}
          >
            Ya pagó
          </button>
        </>
      ) : charge.status === "paid" ? (
        <button type="button" onClick={() => setDialog({ kind: "undo", charge })} className={textBtn}>
          Deshacer
        </button>
      ) : null}
      {dialog?.kind === "pay" ? (
        <PayModal charge={charge} contact={contact} today={today} onClose={close} />
      ) : dialog ? (
        <ConfirmModal dialog={dialog} onClose={close} />
      ) : null}
    </div>
  );
}
