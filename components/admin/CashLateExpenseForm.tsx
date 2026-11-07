"use client";

import { useMemo, useState } from "react";
import { addExpenseToClosedCashSession } from "@/app/actions/admin/cash-late-expense";
import { AdminFormSubmitButton } from "@/components/admin/AdminFormSubmitButton";
import {
  ProductMoneyInput,
  productInputClass,
  productLabelClass,
} from "@/components/admin/product-form-primitives";
import {
  adjustedCloseAfterLateExpenses,
  LATE_EXPENSE_REASON_MIN_LENGTH,
} from "@/lib/cash-late-expense";
import type { ExpenseKind } from "@/lib/expenses-constants";
import { formatCop } from "@/lib/money";

export type LateExpenseConceptChoice = {
  id: string;
  name: string;
  category: string;
  appliesToGasto: boolean;
  appliesToEgreso: boolean;
  allowsCustomText: boolean;
  defaultPayment: string;
};

const PAYMENTS = [
  { value: "efectivo", label: "Efectivo" },
  { value: "transferencia", label: "Transferencia" },
  { value: "tarjeta", label: "Tarjeta" },
  { value: "otro", label: "Otro" },
] as const;

function usablePayment(raw: string | undefined): string {
  if (
    raw === "efectivo" ||
    raw === "transferencia" ||
    raw === "tarjeta" ||
    raw === "otro"
  ) {
    return raw;
  }
  return "transferencia";
}

function diffLabel(cents: number): string {
  if (cents === 0) return "cuadra";
  if (cents > 0) return `sobrante ${formatCop(cents)}`;
  return `faltante ${formatCop(Math.abs(cents))}`;
}

export function CashLateExpenseForm({
  sessionId,
  submissionId,
  concepts,
  expectedCashCents,
  countedCashCents,
  existingLateCashCents,
}: {
  sessionId: string;
  submissionId: string;
  concepts: LateExpenseConceptChoice[];
  expectedCashCents: number;
  countedCashCents: number;
  existingLateCashCents: number;
}) {
  const [kind, setKind] = useState<ExpenseKind>("gasto");
  const options = useMemo(
    () =>
      concepts.filter((concept) =>
        kind === "egreso" ? concept.appliesToEgreso : concept.appliesToGasto,
      ),
    [concepts, kind],
  );
  const [conceptId, setConceptId] = useState(options[0]?.id ?? "");
  const selected =
    options.find((concept) => concept.id === conceptId) ?? options[0] ?? null;
  const [payment, setPayment] = useState(usablePayment(selected?.defaultPayment));
  const [amount, setAmount] = useState(0);
  const [reason, setReason] = useState("");

  function onKind(next: ExpenseKind) {
    setKind(next);
    const nextOptions = concepts.filter((concept) =>
      next === "egreso" ? concept.appliesToEgreso : concept.appliesToGasto,
    );
    const first = nextOptions[0];
    setConceptId(first?.id ?? "");
    if (first?.defaultPayment) setPayment(usablePayment(first.defaultPayment));
  }

  const previewLines = [
    {
      amount_cents: existingLateCashCents,
      payment_method: "efectivo",
      is_cancelled: false,
    },
    ...(payment === "efectivo" && amount > 0
      ? [{ amount_cents: amount, payment_method: "efectivo", is_cancelled: false }]
      : []),
  ];
  const preview = adjustedCloseAfterLateExpenses({
    expectedCashCents,
    countedCashCents,
    lateLines: previewLines,
  });
  const originalDiff = countedCashCents - expectedCashCents;
  const reasonOk = reason.trim().length >= LATE_EXPENSE_REASON_MIN_LENGTH;
  const canSubmit = Boolean(selected) && amount > 0 && reasonOk;

  return (
    <form action={addExpenseToClosedCashSession} className="mt-4 max-w-xl">
      <input type="hidden" name="session_id" value={sessionId} />
      <input type="hidden" name="submission_id" value={submissionId} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className={productLabelClass}>Tipo</span>
          <select
            name="expense_kind"
            value={kind}
            onChange={(event) => onKind(event.target.value === "egreso" ? "egreso" : "gasto")}
            className={productInputClass}
          >
            <option value="gasto">Gasto</option>
            <option value="egreso">Egreso</option>
          </select>
        </label>
        <label className="block">
          <span className={productLabelClass}>Medio</span>
          <select
            name="payment_method"
            value={payment}
            onChange={(event) => setPayment(event.target.value)}
            className={productInputClass}
          >
            {PAYMENTS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="mt-3 block">
        <span className={productLabelClass}>Concepto</span>
        <select
          name="concept_id"
          value={selected?.id ?? ""}
          onChange={(event) => {
            const next = options.find((concept) => concept.id === event.target.value);
            setConceptId(event.target.value);
            if (next?.defaultPayment) setPayment(usablePayment(next.defaultPayment));
          }}
          className={productInputClass}
          required
        >
          {options.map((concept) => (
            <option key={concept.id} value={concept.id}>
              {concept.name}
            </option>
          ))}
        </select>
      </label>
      {selected?.allowsCustomText ? (
        <label className="mt-3 block">
          <span className={productLabelClass}>Cuál</span>
          <input
            name="custom_concept"
            required
            minLength={2}
            className={productInputClass}
            placeholder="El gasto que se olvidó"
          />
        </label>
      ) : null}
      <div className="mt-3">
        <span className={productLabelClass}>Monto</span>
        <ProductMoneyInput
          name="amount_cents"
          value={amount}
          onChange={setAmount}
          required
        />
      </div>
      <label className="mt-3 block">
        <span className={productLabelClass}>Por qué no quedó en el cierre</span>
        <textarea
          name="reason"
          required
          minLength={LATE_EXPENSE_REASON_MIN_LENGTH}
          rows={3}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Se pagó el domicilio en efectivo y no se cargó antes de contar."
          className={`${productInputClass} resize-none`}
        />
      </label>
      {amount > 0 ? (
        <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
          El conteo sigue en {formatCop(countedCashCents)}. El cierre quedó{" "}
          {diffLabel(originalDiff)}.
          {payment === "efectivo"
            ? ` Con este efectivo, el ajuste queda ${diffLabel(preview.adjustedDifferenceCents)}.`
            : " Este medio no mueve la gaveta."}
        </p>
      ) : null}
      <AdminFormSubmitButton
        disabled={!canSubmit}
        pendingLabel="Anotando…"
        className="mt-4 rounded-lg border border-zinc-900 bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:border-zinc-200 disabled:bg-zinc-200 disabled:text-zinc-500 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900 dark:disabled:border-zinc-700 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-500"
      >
        Anotar en este cierre
      </AdminFormSubmitButton>
    </form>
  );
}
