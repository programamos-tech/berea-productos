"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Trash2 } from "lucide-react";
import { cancelOrderCreditPayment } from "@/app/actions/admin/order-credit";
import { AdminPortalRoot } from "@/components/admin/AdminPortalRoot";
import { CREDIT_PAYMENT_CANCELLATION_REASON_MIN_LENGTH } from "@/lib/order-credit";
import {
  panelErrorTextClass,
  panelLabelClass,
  panelMutedClass,
  panelSecondaryBtnClass,
  panelStrongClass,
  panelTextareaClass
} from "@/lib/panel-styles";
import { formatCop } from "@/lib/money";

const iconBtnClass =
  "inline-flex size-10 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 disabled:pointer-events-none disabled:opacity-40 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100";

function CancelCreditPaymentModal({
  open,
  paymentId,
  amountLabel,
  onClose,
  onSucceeded,
}: {
  open: boolean;
  paymentId: string;
  amountLabel: string;
  onClose: () => void;
  onSucceeded: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [reason, setReason] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (open) {
      setReason("");
      setLocalError(null);
      setPending(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !pending) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, pending, onClose]);

  if (!open || !mounted) return null;

  const minLen = CREDIT_PAYMENT_CANCELLATION_REASON_MIN_LENGTH;

  return createPortal(
    <AdminPortalRoot>
      <>
        <button
          type="button"
          className="fixed inset-0 z-[100] bg-zinc-950/30 lg:left-64 dark:bg-black/50"
          aria-label="Cerrar"
          onClick={pending ? undefined : onClose}
        />
        <div className="pointer-events-none fixed inset-x-0 bottom-0 top-14 z-[101] flex items-center justify-center p-4 sm:top-16 sm:p-6 lg:left-64">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-credit-payment-title"
            className="pointer-events-auto relative w-full max-w-md rounded-xl border border-zinc-200 bg-white p-6 shadow-lg shadow-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-900 dark:shadow-black/40"
          >
            <h2
              id="cancel-credit-payment-title"
              className={`text-xl font-medium ${panelStrongClass}`}
            >
              Anular abono
            </h2>
            <p className={`mt-1.5 text-[15px] leading-relaxed ${panelMutedClass}`}>
              <span className="font-medium text-zinc-800 dark:text-zinc-200">
                {amountLabel}
              </span>
              {" — "}
              deja de contar en el saldo, en la caja del día en que se cobró y
              en los reportes (cómo va la tienda y por periodo). El registro
              queda con el motivo.
            </p>
            <label htmlFor="cancel-reason" className={`mt-5 ${panelLabelClass}`}>
              Motivo
            </label>
            <textarea
              id="cancel-reason"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setLocalError(null);
              }}
              rows={4}
              placeholder="Ej.: monto incorrecto, cobro duplicado, no se recibió el dinero…"
              disabled={pending}
              className={`${panelTextareaClass} min-h-[100px] resize-y`}
            />
            {localError ? (
              <p role="alert" className={`mt-2 text-[15px] ${panelErrorTextClass}`}>
                {localError}
              </p>
            ) : null}
            <div className="mt-6 flex flex-row items-center justify-end gap-2">
              <button
                type="button"
                disabled={pending}
                onClick={onClose}
                className={`${panelSecondaryBtnClass} px-4`}
              >
                Volver
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={async () => {
                  const t = reason.trim();
                  if (t.length < minLen) {
                    setLocalError(
                      `Escribe al menos ${minLen} caracteres explicando el motivo.`,
                    );
                    return;
                  }
                  setPending(true);
                  setLocalError(null);
                  const res = await cancelOrderCreditPayment(paymentId, t);
                  setPending(false);
                  if (!res.ok) {
                    if (res.error === "reason_required") {
                      setLocalError(
                        `El motivo debe tener al menos ${minLen} caracteres.`,
                      );
                    } else if (res.error === "already_cancelled") {
                      setLocalError("Este abono ya está anulado.");
                    } else if (res.error === "auth") {
                      setLocalError("Sesión expirada. Vuelve a iniciar sesión.");
                    } else if (res.error === "forbidden") {
                      setLocalError("No tienes permiso para anular abonos.");
                    } else {
                      setLocalError("No se pudo guardar. Intenta de nuevo.");
                    }
                    return;
                  }
                  onSucceeded();
                }}
                className="inline-flex h-11 items-center justify-center rounded-lg bg-[#b3434a] px-4 text-[15px] font-medium text-white transition-colors hover:bg-[#9c383f] disabled:opacity-50"
              >
                {pending ? "Guardando…" : "Confirmar anulación"}
              </button>
            </div>
          </div>
        </div>
      </>
    </AdminPortalRoot>,
    document.body,
  );
}

export function OrderCreditCancelButton({
  paymentId,
  amountCents,
  canCancel,
}: {
  paymentId: string;
  amountCents: number;
  canCancel: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  if (!canCancel) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={iconBtnClass}
        title="Anular abono"
        aria-label="Anular abono"
      >
        <Trash2 className="size-[18px]" strokeWidth={1.65} aria-hidden />
      </button>
      <CancelCreditPaymentModal
        open={open}
        paymentId={paymentId}
        amountLabel={formatCop(amountCents)}
        onClose={() => setOpen(false)}
        onSucceeded={() => {
          setOpen(false);
          router.refresh();
        }}
      />
    </>
  );
}
