"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useState } from "react";
import {
  logWhatsappReminderAction,
  payPlatformChargeAction,
  undoPlatformPaymentAction,
  voidPlatformChargeAction,
} from "@/app/actions/admin/platform-billing";
import { PanelModal } from "@/components/admin/PanelModal";
import { AdminDateInput } from "@/components/admin/product-form-primitives";
import { StatusDot, type StatusDotTone } from "@/components/admin/StatusDot";
import { WhatsAppIcon } from "@/components/brand/WhatsAppIcon";
import { prettyReportDayLabel } from "@/lib/admin-report-range";
import { dayAndAge } from "@/lib/day-age";
import { formatCop } from "@/lib/money";
import {
  panelErrorTextClass,
  panelInputClass,
  panelLabelClass,
  panelLinkClass,
  panelMutedClass,
  panelPrimaryBtnClass,
  panelRowClass,
  panelSecondaryBtnClass,
  panelStrongClass,
} from "@/lib/panel-styles";
import {
  CHARGE_METHODS,
  chargeMethodLabel,
  dueLabel,
  monthTitle,
  reminderText,
  whatsappDigits,
  type BillingContact,
  type ChargeMethod,
  type ChargeStatus,
  type PlatformCharge,
} from "@/lib/platform-billing";

const STATUS: Record<ChargeStatus, { tone: StatusDotTone; label: string }> = {
  overdue: { tone: "red", label: "Vencido" },
  pending: { tone: "amber", label: "Por cobrar" },
  paid: { tone: "green", label: "Pagado" },
  voided: { tone: "gray", label: "Anulado" },
};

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

/** Cobros con sus acciones. Con `showAccount`, cada fila dice de qué cuenta es. */
export function PlatformChargeList({
  charges,
  contacts,
  today,
  showAccount = false,
}: {
  charges: PlatformCharge[];
  contacts: BillingContact[];
  today: string;
  showAccount?: boolean;
}) {
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const contactById = new Map(contacts.map((contact) => [contact.tenantId, contact]));
  const dialogContact = dialog ? contactById.get(dialog.charge.tenantId) : undefined;
  const textBtn = `min-h-11 px-1 text-body transition-colors hover:text-zinc-900 dark:hover:text-zinc-100 ${panelMutedClass}`;

  return (
    <>
      <ul role="list">
        {charges.map((charge) => {
          const contact = contactById.get(charge.tenantId);
          if (!contact) return null;
          const owes = charge.status === "overdue" || charge.status === "pending";
          const { tone, label } = STATUS[charge.status];
          const number = whatsappDigits(contact.phone);
          const reminded = dayAndAge(charge.lastReminder?.at ?? null, today);
          const detail = owes
            ? [
                `${dueLabel(charge.dueDate, today)}`,
                reminded
                  ? `Aviso por ${charge.lastReminder?.channel === "email" ? "correo" : "WhatsApp"} ${reminded.ago.toLowerCase()}`
                  : null,
              ]
            : charge.status === "paid"
              ? [
                  charge.paidOn ? `Pagó el ${prettyReportDayLabel(charge.paidOn)}` : null,
                  chargeMethodLabel(charge.method),
                  charge.note,
                ]
              : [charge.voidReason];
          return (
            <li
              key={charge.id}
              className={`flex flex-wrap items-center gap-x-6 gap-y-2 py-4 first:border-t-0 ${panelRowClass}`}
            >
              <div className="min-w-0 flex-1 basis-60">
                <p className={`break-words text-body font-medium ${panelStrongClass}`}>
                  {showAccount ? (
                    <Link
                      href={`/admin/cuentas/${contact.tenantId}`}
                      className="underline-offset-2 hover:underline"
                    >
                      {contact.tradeName}
                    </Link>
                  ) : (
                    monthTitle(charge.month)
                  )}
                </p>
                <p className={`mt-0.5 break-words text-caption ${panelMutedClass}`}>
                  {[showAccount ? monthTitle(charge.month) : null, ...detail]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <div className="flex items-baseline gap-5 max-sm:w-full max-sm:justify-between">
                <span className={`text-body ${panelStrongClass}`}>
                  <StatusDot tone={tone}>{label}</StatusDot>
                </span>
                <span
                  className={`min-w-24 text-right text-heading font-medium tabular-nums ${
                    charge.status === "voided" ? `line-through ${panelMutedClass}` : panelStrongClass
                  }`}
                >
                  {formatCop(charge.amountCents)}
                </span>
              </div>
              <div
                className={`flex items-center gap-2 max-sm:w-full sm:justify-end ${showAccount ? "sm:w-[19.5rem]" : "sm:ml-auto"}`}
              >
                {owes ? (
                  <>
                    <button type="button" onClick={() => setDialog({ kind: "void", charge })} className={textBtn}>
                      Anular
                    </button>
                    {number ? (
                      <a
                        href={`https://wa.me/${number}?text=${encodeURIComponent(reminderText(contact, charge, today))}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => void logWhatsappReminderAction(charge.id)}
                        className={`${panelSecondaryBtnClass} gap-2 px-3.5 max-sm:flex-1`}
                      >
                        <WhatsAppIcon className="size-4" />
                        Recordar
                      </a>
                    ) : (
                      <Link
                        href={`/admin/cuentas/${contact.tenantId}/editar`}
                        className={`inline-flex min-h-11 items-center px-1 text-body ${panelLinkClass}`}
                      >
                        Agregar WhatsApp
                      </Link>
                    )}
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      onClick={() => setDialog({ kind: "pay", charge })}
                      className={`${panelPrimaryBtnClass} h-11 whitespace-nowrap !px-4 !text-[15px] max-sm:flex-1`}
                    >
                      Ya pagó
                    </button>
                  </>
                ) : charge.status === "paid" ? (
                  <button type="button" onClick={() => setDialog({ kind: "undo", charge })} className={textBtn}>
                    Deshacer
                  </button>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
      {dialog?.kind === "pay" && dialogContact ? (
        <PayModal
          charge={dialog.charge}
          contact={dialogContact}
          today={today}
          onClose={() => setDialog(null)}
        />
      ) : dialog ? (
        <ConfirmModal dialog={dialog} onClose={() => setDialog(null)} />
      ) : null}
    </>
  );
}
