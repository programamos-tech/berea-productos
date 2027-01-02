"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import { PanelModal } from "@/components/admin/PanelModal";
import { ProductMoneyInput } from "@/components/admin/product-form-primitives";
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

export type AbonoFormState = {
  error: string | null;
  /** Cuántos abonos se han guardado: la ventana se cierra cuando sube. */
  saved: number;
};

export type AbonoMethod = { id: string; title: string; hint: string };

type Props = {
  action: (prev: AbonoFormState, data: FormData) => Promise<AbonoFormState>;
  /** Campos que identifican la deuda. */
  hidden: Record<string, string>;
  /** «Ana Pérez debe», «Le debes a Milagros». */
  owes: string;
  pendingCents: number;
  methods: AbonoMethod[];
  texts: { amount: string; all: string; left: string };
};

function AbonoModal({
  action,
  hidden,
  owes,
  pendingCents,
  methods,
  texts,
  onClose,
}: Props & { onClose: () => void }) {
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState(methods[0].id);
  const [state, dispatch, pending] = useActionState(action, { error: null, saved: 0 });

  useEffect(() => {
    if (state.saved > 0) onClose();
  }, [state.saved, onClose]);

  const over = amount > pendingCents;
  const canSubmit = amount > 0 && !over && !pending;

  return (
    <PanelModal
      title="Registrar abono"
      onClose={pending ? () => {} : onClose}
      description={
        <p className={`mt-1 text-body ${panelMutedClass}`}>
          {owes} <span className={panelStrongClass}>{formatCop(pendingCents)}</span>
        </p>
      }
    >
      <form
        action={dispatch}
        onSubmit={(event) => {
          // Así el formulario no se vacía cuando el servidor devuelve un error.
          event.preventDefault();
          if (!canSubmit) return;
          const data = new FormData(event.currentTarget);
          startTransition(() => dispatch(data));
        }}
      >
        {Object.entries(hidden).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        <input type="hidden" name="payment_method" value={method} />

        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="abono-monto" className={panelLabelClass}>
            {texts.amount}
          </label>
          <button
            type="button"
            onClick={() => setAmount(pendingCents)}
            className={`min-h-9 text-body ${panelLinkClass}`}
          >
            {texts.all}
          </button>
        </div>
        <ProductMoneyInput
          id="abono-monto"
          name="amount_cents"
          value={amount}
          required
          onChange={setAmount}
        />
        {over ? (
          <p role="alert" className={`mt-1.5 text-caption ${panelErrorTextClass}`}>
            Es más de lo que se debe.
          </p>
        ) : null}

        <div className="mt-5 grid grid-cols-2 gap-2" role="group" aria-label="Medio de pago">
          {methods.map((option) => {
            const active = option.id === method;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => setMethod(option.id)}
                className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
                  active
                    ? "border-[var(--admin-coral)] bg-[var(--admin-coral-mist)] dark:bg-zinc-800"
                    : "border-zinc-200 hover:border-zinc-300 dark:border-zinc-700 dark:hover:border-zinc-600"
                }`}
              >
                <span className={`block text-body font-medium ${panelStrongClass}`}>
                  {option.title}
                </span>
                <span className={`block text-caption ${panelMutedClass}`}>{option.hint}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-5">
          <label htmlFor="abono-nota" className={panelLabelClass}>
            Nota (opcional)
          </label>
          <input
            id="abono-nota"
            name="notes"
            type="text"
            autoComplete="off"
            placeholder="Ej. Nequi, comprobante 4821"
            className={panelInputClass}
          />
        </div>

        <p
          aria-live="polite"
          className={`mt-5 flex items-baseline justify-between gap-4 pt-4 text-body ${panelRowClass} ${panelMutedClass}`}
        >
          {texts.left}
          <span className={`text-title font-medium tabular-nums ${panelStrongClass}`}>
            {over ? "—" : formatCop(Math.max(0, pendingCents - amount))}
          </span>
        </p>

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
          <button
            type="submit"
            disabled={!canSubmit}
            className={`${panelPrimaryBtnClass} h-11 flex-1`}
          >
            {pending ? "Guardando…" : "Guardar abono"}
          </button>
        </div>
      </form>
    </PanelModal>
  );
}

/** Botón «Registrar abono» con su ventana. */
export function AbonoButton(props: Props) {
  const [open, setOpen] = useState(false);
  if (props.pendingCents <= 0) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className={`${panelPrimaryBtnClass} h-11`}
      >
        Registrar abono
      </button>
      {open ? <AbonoModal {...props} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
