"use client";

import { useEffect, useState } from "react";
import {
  closeCashRegisterSession,
  openCashRegisterSession,
} from "@/app/actions/admin/cash-register";
import { AdminFormSubmitButton } from "@/components/admin/AdminFormSubmitButton";
import { ProductMoneyInput } from "@/components/admin/product-form-primitives";
import { StaticCopCents } from "@/components/admin/ReportsAnimatedFigures";
import { StatusDot } from "@/components/admin/StatusDot";
import type {
  CashDayBlindSummary,
  CashExpenseLine,
  CashStockOutLine,
} from "@/lib/cash-register";
import {
  panelErrorTextClass,
  panelLabelClass as labelClass,
  panelMutedClass,
  panelPrimaryBtnClass,
  panelRowClass,
  panelSecondaryBtnClass,
  panelSectionTitleClass,
  panelStrongClass,
  panelTextareaClass,
  panelThClass,
} from "@/lib/panel-styles";
import { formatCop } from "@/lib/money";

function newSubmissionId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `caja_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

function paymentLabel(pm: string) {
  switch (pm) {
    case "efectivo":
    case "cash":
      return "Efectivo";
    case "transferencia":
    case "transfer":
      return "Transferencia";
    case "tarjeta":
      return "Tarjeta";
    default:
      return pm || "Otro";
  }
}

/** Cifra con su nombre encima, sin recuadro. */
function CashFigure({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className={`text-[15px] ${panelMutedClass}`}>{label}</dt>
      <dd className={`mt-1 text-[22px] font-medium leading-tight ${panelStrongClass}`}>
        {value}
      </dd>
    </div>
  );
}

export function CashRegisterOpenForm({
  suggestedOpeningFloatCents = 0,
}: {
  suggestedOpeningFloatCents?: number;
}) {
  const [floatCents, setFloatCents] = useState(
    Math.max(0, Math.floor(suggestedOpeningFloatCents)),
  );
  const [submissionId] = useState(newSubmissionId);

  useEffect(() => {
    setFloatCents(Math.max(0, Math.floor(suggestedOpeningFloatCents)));
  }, [suggestedOpeningFloatCents]);

  return (
    <form
      action={openCashRegisterSession}
      className="grid gap-5"
      onSubmit={(e) => {
        if (floatCents !== 0) return;
        const ok = window.confirm(
          "El arrastre está en $0.\n\n¿Abrir caja en 0? (El cambio de $100.000 no se suma.)",
        );
        if (!ok) e.preventDefault();
      }}
    >
      <input type="hidden" name="submission_id" value={submissionId} />
      <p className={`text-[15px] leading-relaxed ${panelMutedClass}`}>
        Confirma el efectivo que quedó del cierre anterior, sin sumar el cambio
        de $100.000.
      </p>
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
  );
}

function StockOutTable({ lines }: { lines: CashStockOutLine[] }) {
  if (lines.length === 0) {
    return (
      <p className={`text-[15px] ${panelMutedClass}`}>
        No hay unidades vendidas registradas en este día.
      </p>
    );
  }
  return (
    <table className="w-full text-left text-[15px]">
      <thead>
        <tr>
          <th className={panelThClass}>Producto</th>
          <th className={`${panelThClass} text-right`}>Unidades</th>
          <th className={`${panelThClass} !pr-0 text-right`}>Quedan</th>
        </tr>
      </thead>
      <tbody>
        {lines.map((l) => (
          <tr key={l.product_id} className={panelRowClass}>
            <td className={`py-3 pr-4 ${panelStrongClass}`}>
              {l.name}
              {l.reference ? (
                <span className={`block text-sm ${panelMutedClass}`}>
                  {l.reference}
                </span>
              ) : null}
            </td>
            <td className={`py-3 pr-4 text-right font-medium ${panelStrongClass}`}>
              {l.quantity}
            </td>
            <td className={`py-3 text-right ${panelMutedClass}`}>
              {l.stock_remaining == null ? "—" : l.stock_remaining}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ExpensesTable({ lines }: { lines: CashExpenseLine[] }) {
  if (lines.length === 0) {
    return (
      <p className={`text-[15px] ${panelMutedClass}`}>
        No hay egresos en este día.
      </p>
    );
  }
  return (
    <table className="w-full text-left text-[15px]">
      <thead>
        <tr>
          <th className={panelThClass}>Concepto</th>
          <th className={panelThClass}>Medio</th>
          <th className={`${panelThClass} !pr-0 text-right`}>Monto</th>
        </tr>
      </thead>
      <tbody>
        {lines.map((l) => (
          <tr key={l.id} className={panelRowClass}>
            <td className={`py-3 pr-4 ${panelStrongClass}`}>{l.concept}</td>
            <td className={`py-3 pr-4 ${panelMutedClass}`}>
              {paymentLabel(l.payment_method)}
            </td>
            <td
              className={`whitespace-nowrap py-3 text-right font-medium ${panelStrongClass}`}
            >
              {formatCop(l.amount_cents ?? 0)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function DayBreakdown({
  title,
  total,
  rows,
  empty,
  children,
}: {
  title: string;
  total: number;
  rows: { label: string; cents: number }[];
  empty: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="min-w-0">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className={panelSectionTitleClass}>{title}</h3>
        <p className={`text-[17px] font-medium ${panelStrongClass}`}>
          {formatCop(total)}
        </p>
      </div>
      {rows.length === 0 ? (
        <p className={`mt-3 text-[15px] ${panelMutedClass}`}>{empty}</p>
      ) : (
        <ul className="mt-3">
          {rows.map((r) => (
            <li
              key={r.label}
              className={`flex justify-between gap-3 py-2.5 text-[15px] ${panelRowClass}`}
            >
              <span className={panelMutedClass}>{r.label}</span>
              <span className={panelStrongClass}>{formatCop(r.cents)}</span>
            </li>
          ))}
        </ul>
      )}
      {children}
    </section>
  );
}

/** Cierre a ciegas: resumen del turno + conteo; esperado solo tras cerrar. */
export function CashRegisterClosePanel({
  sessionId,
  blind,
  errorBanner,
  onDismiss,
  preview = false,
}: {
  sessionId: string;
  blind: CashDayBlindSummary;
  errorBanner?: string | null;
  onDismiss?: () => void;
  /** Solo UI: no envía el cierre. */
  preview?: boolean;
}) {
  const [countedCents, setCountedCents] = useState(0);
  const [notes, setNotes] = useState("");
  const [submissionId] = useState(newSubmissionId);

  const moneyInRows: { label: string; cents: number }[] = [
    { label: "Efectivo", cents: blind.salesCashCents },
    { label: "Transferencia", cents: blind.salesTransferCents },
    { label: "Datáfono", cents: blind.salesCardCents },
    { label: "Mixto", cents: blind.salesMixedCents },
    { label: "Otros / web", cents: blind.salesOtherCents },
  ].filter((r) => r.cents > 0);

  const moneyOutRows: { label: string; cents: number }[] = [
    { label: "En efectivo", cents: blind.expensesCashCents },
    { label: "Otros medios", cents: blind.expensesOtherCents },
  ].filter((r) => r.cents > 0);

  const cashDrawerExpenses = blind.expenseLines.filter(
    (l) => l.affects_cash_drawer,
  );

  const metricRows: { label: string; value: number }[] = [
    {
      label: "Efectivo día anterior",
      value: blind.openingFloatCents,
    },
    {
      label: "Cobros efectivo",
      value: blind.salesCashCents,
    },
    {
      label: "Transferencias",
      value: blind.salesTransferCents,
    },
    {
      label: "Datáfono",
      value: blind.salesCardCents,
    },
    {
      label: "Egresos efectivo",
      value: blind.expensesCashCents,
    },
    {
      label: "Efectivo esperado",
      value: blind.expectedCashCents,
    },
  ];

  return (
    <form
      action={preview ? undefined : closeCashRegisterSession}
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(e) => {
        if (preview) {
          e.preventDefault();
          return;
        }
        if (countedCents !== 0) return;
        const ok = window.confirm(
          "El efectivo contado está en $0.\n\n¿Cierras la caja en 0? El resultado (esperado y diferencia) se ve después, ya cerrada.",
        );
        if (!ok) e.preventDefault();
      }}
    >
      <input type="hidden" name="session_id" value={sessionId} />
      <input type="hidden" name="submission_id" value={submissionId} />

      <div className="admin-panel-scroll min-h-0 flex-1 space-y-7 overflow-y-auto px-6 pb-6 pt-3 sm:px-8">
        {errorBanner ? (
          <p role="alert" className={`text-[15px] ${panelErrorTextClass}`}>
            {errorBanner}
          </p>
        ) : null}

        {preview ? (
          <p className={`text-[15px] ${panelMutedClass}`}>
            Vista previa: el cierre real de hoy no se modifica.
          </p>
        ) : null}

        <dl className="grid grid-cols-2 gap-x-8 gap-y-6 sm:grid-cols-3">
          {metricRows.map((r) => (
            <CashFigure key={r.label} label={r.label} value={formatCop(r.value)} />
          ))}
        </dl>

        <div className={`grid gap-x-12 gap-y-8 pt-7 md:grid-cols-2 ${panelRowClass}`}>
          <DayBreakdown
            title="Ingresos del día"
            total={blind.salesTotalCents}
            rows={moneyInRows}
            empty="Sin cobros registrados hoy."
          >
            <p className={`mt-3 text-sm ${panelMutedClass}`}>
              {blind.salesCount} {blind.salesCount === 1 ? "venta" : "ventas"}
            </p>
          </DayBreakdown>
          <DayBreakdown
            title="Egresos del día"
            total={blind.expensesTotalCents}
            rows={moneyOutRows}
            empty="Sin egresos hoy."
          >
            {cashDrawerExpenses.length > 0 ? (
              <>
                <p className={`mt-4 text-sm ${panelMutedClass}`}>
                  Pagados con efectivo de la caja
                </p>
                <ul className="mt-1.5 space-y-1.5">
                  {cashDrawerExpenses.map((line) => (
                    <li
                      key={line.id}
                      className={`flex justify-between gap-3 text-sm ${panelMutedClass}`}
                    >
                      <span className="min-w-0 break-words">{line.concept}</span>
                      <span className="shrink-0">{formatCop(line.amount_cents)}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </DayBreakdown>
        </div>

        <section className={`grid gap-x-12 gap-y-5 pt-7 md:grid-cols-2 ${panelRowClass}`}>
          <div>
            <p className={labelClass}>Efectivo contado</p>
            <ProductMoneyInput
              panel
              ariaLabel="Efectivo contado"
              name="counted_cash_cents"
              value={countedCents}
              onChange={setCountedCents}
              required={!preview}
              disabled={preview}
            />
          </div>
          <div>
            <label htmlFor="caja-notes" className={labelClass}>
              Nota del cierre (obligatoria)
            </label>
            <textarea
              id="caja-notes"
              name="notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Resumen del día, novedades o motivo si no cuadra"
              required={!preview}
              disabled={preview}
              className={`${panelTextareaClass} resize-none`}
            />
          </div>
        </section>
      </div>

      <div
        className={`flex shrink-0 items-center justify-end gap-3 px-6 py-4 sm:px-8 ${panelRowClass}`}
      >
        <button
          type="button"
          onClick={onDismiss}
          className={`${panelSecondaryBtnClass} px-5`}
        >
          {preview ? "Cerrar vista previa" : "Ahora no"}
        </button>
        {preview ? null : (
          <AdminFormSubmitButton
            pendingLabel="Cerrando…"
            className={`${panelPrimaryBtnClass} h-11 !text-[15px]`}
          >
            Cerrar caja
          </AdminFormSubmitButton>
        )}
      </div>
    </form>
  );
}

export function CashStockOutReadonly({ lines }: { lines: CashStockOutLine[] }) {
  return (
    <section className="min-w-0">
      <h2 className={`mb-4 ${panelSectionTitleClass}`}>Productos vendidos</h2>
      <div className="admin-panel-scroll max-h-[28rem] overflow-y-auto">
        <StockOutTable lines={lines} />
      </div>
    </section>
  );
}

export function CashExpensesReadonly({ lines }: { lines: CashExpenseLine[] }) {
  return (
    <section className="min-w-0">
      <h2 className={`mb-4 ${panelSectionTitleClass}`}>Egresos</h2>
      <div className="admin-panel-scroll max-h-[28rem] overflow-y-auto">
        <ExpensesTable lines={lines} />
      </div>
    </section>
  );
}

/** Resumen del cierre: las ventas del día en grande y el resto debajo. */
export function CashClosedMoneyGrid({
  salesTotalCents,
  rows,
}: {
  salesTotalCents: number | null;
  rows: Array<{ label: string; value: number | null }>;
}) {
  return (
    <div>
      <p className={`text-[15px] ${panelMutedClass}`}>Ventas totales</p>
      <p
        className={`mt-1 text-[42px] font-medium leading-none tracking-[-0.02em] sm:text-[56px] ${panelStrongClass}`}
      >
        {salesTotalCents == null ? "—" : <StaticCopCents cents={salesTotalCents} />}
      </p>
      <dl className="mt-9 grid grid-cols-2 gap-x-8 gap-y-7 md:grid-cols-4">
        {rows.map((r) => (
          <CashFigure
            key={r.label}
            label={r.label}
            value={r.value == null ? "—" : <StaticCopCents cents={r.value} />}
          />
        ))}
      </dl>
    </div>
  );
}

/** Contado menos esperado: punto verde si cuadra o sobra, rojo si falta. */
export function CashDifference({ diff }: { diff: number }) {
  return (
    <StatusDot tone={diff < 0 ? "red" : "green"}>
      {diff === 0
        ? "Cuadró"
        : diff > 0
          ? `Sobran ${formatCop(diff)}`
          : `Faltan ${formatCop(Math.abs(diff))}`}
    </StatusDot>
  );
}
