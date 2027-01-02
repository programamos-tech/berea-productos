"use client";

import { useEffect, useState } from "react";
import { openCashRegisterSession } from "@/app/actions/admin/cash-register";
import { AdminFormSubmitButton } from "@/components/admin/AdminFormSubmitButton";
import { ProductMoneyInput } from "@/components/admin/product-form-primitives";
import {
  panelLabelClass as labelClass,
  panelMutedClass,
  panelPrimaryBtnClass,
  panelStrongClass,
  panelWarnTextClass,
} from "@/lib/panel-styles";
import { formatCop } from "@/lib/money";

function newSubmissionId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `caja_open_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

function greetingForHour(hour: number): string {
  if (hour < 12) return "buenos días";
  if (hour < 19) return "buenas tardes";
  return "buenas noches";
}

export function CashRegisterMorningGateModal({
  businessDayLabel,
  displayName,
  suggestedOpeningFloatCents = 0,
  demoMode = false,
}: {
  businessDayLabel: string;
  displayName: string | null;
  /** Contado del último cierre (arrastre). */
  suggestedOpeningFloatCents?: number;
  /** Solo preview: no abre caja de verdad. */
  demoMode?: boolean;
}) {
  const [floatCents, setFloatCents] = useState(
    Math.max(0, Math.floor(suggestedOpeningFloatCents)),
  );
  const [submissionId] = useState(newSubmissionId);
  const [hello, setHello] = useState("buenos días");
  const [demoDone, setDemoDone] = useState(false);
  const name = displayName?.trim() || "vendedora";

  useEffect(() => {
    setHello(greetingForHour(new Date().getHours()));
  }, []);

  useEffect(() => {
    setFloatCents(Math.max(0, Math.floor(suggestedOpeningFloatCents)));
  }, [suggestedOpeningFloatCents]);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-zinc-950/40 p-4 dark:bg-black/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="caja-morning-title"
    >
      <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-6 shadow-lg shadow-zinc-900/10 sm:p-8 dark:border-zinc-700 dark:bg-zinc-950 dark:shadow-black/40">
        {demoMode ? (
          <p className={`mb-4 text-sm ${panelWarnTextClass}`}>
            Simulación · así lo ve {name} al entrar mañana (sin caja abierta).
          </p>
        ) : null}
        <h2
          id="caja-morning-title"
          className={`text-[22px] font-medium leading-tight ${panelStrongClass}`}
        >
          Hola, {hello}
        </h2>
        <p className={`mt-1 text-[15px] ${panelStrongClass}`}>{name}</p>
        <p className={`mt-3 text-[15px] leading-relaxed ${panelMutedClass}`}>
          Abre la caja de {businessDayLabel}. Confirma el efectivo que quedó del
          cierre anterior, sin sumar el cambio de $100.000.
        </p>

        {demoDone ? (
          <div className={`mt-6 space-y-2 text-[15px] ${panelStrongClass}`}>
            <p className="font-medium">Caja abierta (simulado).</p>
            <p className={panelMutedClass}>
              En producción, al confirmar, ya podría ir a Ventas a facturar. El menú
              dejaría de estar bloqueado.
            </p>
          </div>
        ) : (
          <form
            action={demoMode ? undefined : openCashRegisterSession}
            className="mt-6 space-y-4"
            onSubmit={(e) => {
              if (floatCents === 0) {
                const ok = window.confirm(
                  "El arrastre está en $0.\n\n¿Abrir caja en 0? (El cambio de $100.000 no se suma.)",
                );
                if (!ok) {
                  e.preventDefault();
                  return;
                }
              }
              if (demoMode) {
                e.preventDefault();
                setDemoDone(true);
              }
            }}
          >
            {!demoMode ? (
              <input type="hidden" name="submission_id" value={submissionId} />
            ) : null}
            <div>
              <span className={labelClass}>Efectivo del día anterior</span>
              <div>
                <ProductMoneyInput
                  panel
                  ariaLabel="Efectivo del día anterior"
                  name="opening_float_cents"
                  value={floatCents}
                  onChange={setFloatCents}
                  required
                />
              </div>
              {suggestedOpeningFloatCents > 0 ? (
                <p className={`mt-1.5 text-sm ${panelMutedClass}`}>
                  Último cierre: {formatCop(suggestedOpeningFloatCents)}
                </p>
              ) : null}
            </div>
            <AdminFormSubmitButton
              pendingLabel="Abriendo…"
              className={`${panelPrimaryBtnClass} h-12 w-full`}
            >
              Abrir caja
            </AdminFormSubmitButton>
          </form>
        )}
      </div>
    </div>
  );
}
