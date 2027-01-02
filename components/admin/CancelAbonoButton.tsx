"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PanelModal } from "@/components/admin/PanelModal";
import { formatCop } from "@/lib/money";
import { CREDIT_PAYMENT_CANCELLATION_REASON_MIN_LENGTH as REASON_MIN } from "@/lib/order-credit";
import {
  panelErrorTextClass,
  panelLabelClass,
  panelMutedClass,
  panelSecondaryBtnClass,
  panelTextareaClass,
} from "@/lib/panel-styles";

const ERRORS: Record<string, string> = {
  already_cancelled: "Este abono ya está anulado.",
  auth: "La sesión se cerró. Vuelve a entrar.",
  forbidden: "No tienes permiso para anular abonos.",
};
const FALLBACK = "No se pudo anular. Inténtalo otra vez.";

type Props = {
  amountCents: number;
  onCancel: (reason: string) => Promise<{ ok: true } | { ok: false; error: string }>;
};

function CancelAbonoModal({ amountCents, onCancel, onClose }: Props & { onClose: () => void }) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const ready = reason.trim().length >= REASON_MIN;

  async function submit() {
    if (!ready || pending) return;
    setPending(true);
    setError(null);
    try {
      const res = await onCancel(reason.trim());
      if (res.ok) {
        onClose();
        router.refresh();
        return;
      }
      setError(ERRORS[res.error] ?? FALLBACK);
    } catch {
      setError(FALLBACK);
    }
    setPending(false);
  }

  return (
    <PanelModal
      title={`¿Anular el abono de ${formatCop(amountCents)}?`}
      onClose={pending ? () => {} : onClose}
      description={
        <p className={`mt-1 text-body ${panelMutedClass}`}>
          La deuda vuelve a subir, y el abono sale de la caja y de los reportes del
          día en que se registró. Queda en la lista con su motivo.
        </p>
      }
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <label htmlFor="abono-motivo" className={panelLabelClass}>
          Motivo
        </label>
        <textarea
          id="abono-motivo"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={3}
          disabled={pending}
          placeholder="Ej. El monto estaba mal"
          className={panelTextareaClass}
        />
        <p className={`mt-1 text-caption ${panelMutedClass}`}>Mínimo {REASON_MIN} letras.</p>
        {error ? (
          <p role="alert" className={`mt-2 text-body ${panelErrorTextClass}`}>
            {error}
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
            {pending ? "Anulando…" : "Sí, anular"}
          </button>
        </div>
      </form>
    </PanelModal>
  );
}

export function CancelAbonoButton({ amountCents, onCancel }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={`Anular abono de ${formatCop(amountCents)}`}
        className={`inline-flex min-h-11 items-center px-2 text-body transition-colors hover:text-[var(--admin-loss)] dark:hover:text-[var(--admin-loss-dark)] ${panelMutedClass}`}
      >
        Anular
      </button>
      {open ? (
        <CancelAbonoModal
          amountCents={amountCents}
          onCancel={onCancel}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}
