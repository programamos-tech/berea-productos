"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import { savePlatformPlanAction } from "@/app/actions/admin/platform-billing";
import { PanelModal } from "@/components/admin/PanelModal";
import { ProductMoneyInput } from "@/components/admin/product-form-primitives";
import { PanelSwitch } from "@/components/admin/SettingsSwitchRow";
import { addYearMonths } from "@/lib/admin-report-range";
import { formatCop } from "@/lib/money";
import {
  panelErrorTextClass,
  panelInputClass,
  panelLabelClass,
  panelMutedClass,
  panelPrimaryBtnClass,
  panelRowClass,
  panelSecondaryBtnClass,
  panelStrongClass,
} from "@/lib/panel-styles";
import { BLOCK_AFTER_OPTIONS, monthTitle, type PlatformPlan } from "@/lib/platform-billing";

type Props = {
  tenantId: string;
  tradeName: string;
  plan: PlatformPlan | null;
  /** `YYYY-MM` de hoy. */
  currentMonth: string;
};

function PlanModal({ tenantId, tradeName, plan, currentMonth, onClose }: Props & { onClose: () => void }) {
  const [amount, setAmount] = useState(plan?.amountCents ?? 0);
  const [day, setDay] = useState(plan?.billingDay ?? 5);
  const [firstMonth, setFirstMonth] = useState(plan?.firstMonth ?? currentMonth);
  const [auto, setAuto] = useState(plan?.autoReminders ?? true);
  const [paused, setPaused] = useState(plan?.paused ?? false);
  const [block, setBlock] = useState(plan ? plan.blockAfterDays : 3);
  const [state, dispatch, pending] = useActionState(savePlatformPlanAction, {
    error: null,
    saved: 0,
  });
  useEffect(() => {
    if (state.saved > 0) onClose();
  }, [state.saved, onClose]);

  const months = [-2, -1, 0, 1, 2, 3]
    .map((delta) => addYearMonths(currentMonth, delta))
    .filter((month): month is string => Boolean(month));
  if (!months.includes(firstMonth)) months.unshift(firstMonth);
  const canSubmit = amount > 0 && !pending;

  return (
    <PanelModal
      title="Mensualidad"
      onClose={pending ? () => {} : onClose}
      description={<p className={`mt-1 text-body ${panelMutedClass}`}>{tradeName}</p>}
    >
      <form
        action={dispatch}
        onSubmit={(event) => {
          event.preventDefault();
          if (!canSubmit) return;
          const data = new FormData(event.currentTarget);
          startTransition(() => dispatch(data));
        }}
      >
        <input type="hidden" name="tenant_id" value={tenantId} />
        <input type="hidden" name="auto_reminders" value={auto ? "1" : "0"} />
        <input type="hidden" name="paused" value={paused ? "1" : "0"} />
        <label htmlFor="plan-valor" className={panelLabelClass}>
          ¿Cuánto paga al mes?
        </label>
        <ProductMoneyInput
          id="plan-valor"
          name="amount_cents"
          value={amount}
          required
          onChange={setAmount}
        />
        <div className="mt-4 grid grid-cols-2 gap-3">
          <label>
            <span className={panelLabelClass}>Día de pago</span>
            <select
              name="billing_day"
              value={day}
              onChange={(event) => setDay(Number(event.target.value))}
              className={panelInputClass}
            >
              {Array.from({ length: 31 }, (_, index) => index + 1).map((value) => (
                <option key={value} value={value}>
                  {value === 31 ? "Fin de mes" : `El ${value}`}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className={panelLabelClass}>Se cobra desde</span>
            <select
              name="first_month"
              value={firstMonth}
              onChange={(event) => setFirstMonth(event.target.value)}
              className={panelInputClass}
            >
              {months.map((month) => (
                <option key={month} value={month}>
                  {monthTitle(month)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="mt-4 block">
          <span className={panelLabelClass}>Si no paga, poner el sistema en pausa</span>
          <select
            name="block_after_days"
            value={block ?? ""}
            onChange={(event) =>
              setBlock(event.target.value ? Number(event.target.value) : null)
            }
            className={panelInputClass}
          >
            {BLOCK_AFTER_OPTIONS.map((days) => (
              <option key={days} value={days}>
                {days === 1 ? "1 día después" : `${days} días después`}
              </option>
            ))}
            <option value="">Nunca</option>
          </select>
        </label>

        <div className={`mt-5 flex items-center justify-between gap-6 py-4 ${panelRowClass}`}>
          <div>
            <p className={`text-body ${panelStrongClass}`}>Avisos automáticos por correo</p>
            <p className={`text-caption ${panelMutedClass}`}>
              5 días antes, el día de pago y 3 días después
            </p>
          </div>
          <PanelSwitch label="Avisos automáticos" checked={auto} disabled={pending} onToggle={() => setAuto((on) => !on)} />
        </div>
        {plan ? (
          <div className={`flex items-center justify-between gap-6 py-4 ${panelRowClass}`}>
            <div>
              <p className={`text-body ${panelStrongClass}`}>Pausar los cobros</p>
              <p className={`text-caption ${panelMutedClass}`}>
                No se crean cobros nuevos ni el sistema entra en pausa.
              </p>
            </div>
            <PanelSwitch label="Pausar los cobros" checked={paused} disabled={pending} onToggle={() => setPaused((on) => !on)} />
          </div>
        ) : null}

        {state.error ? (
          <p role="alert" className={`mt-2 text-body ${panelErrorTextClass}`}>
            {state.error}
          </p>
        ) : null}
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={onClose}
            className={`${panelSecondaryBtnClass} px-4`}
          >
            Cancelar
          </button>
          <button type="submit" disabled={!canSubmit} className={`${panelPrimaryBtnClass} h-11 flex-1`}>
            {pending ? "Guardando…" : amount > 0 ? `Guardar ${formatCop(amount)} al mes` : "Guardar"}
          </button>
        </div>
      </form>
    </PanelModal>
  );
}

/** Valor mensual y día de pago de una cuenta. */
export function PlatformPlanButton({ compact = false, ...props }: Props & { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const label = props.plan
    ? "Cambiar mensualidad"
    : compact
      ? "Configurar"
      : "Configurar mensualidad";
  return (
    <div className={compact ? "flex md:justify-end" : undefined}>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={props.plan ? undefined : `Configurar la mensualidad de ${props.tradeName}`}
        onClick={() => setOpen(true)}
        className={`${panelSecondaryBtnClass} ${compact ? "px-4" : "w-full"}`}
      >
        {label}
      </button>
      {open ? <PlanModal {...props} onClose={() => setOpen(false)} /> : null}
    </div>
  );
}
