import { expensePaymentAffectsDailyCashDrawer } from "@/lib/expenses-constants";

/** Motivo escrito, no un “ajuste” de una palabra. */
export const LATE_EXPENSE_REASON_MIN_LENGTH = 12;

/** Tope para evitar un cero de más. El conteo de la noche no se reescribe. */
export const LATE_EXPENSE_MAX_CENTS = 20_000_000;

export type LateExpenseMoneyLine = {
  amount_cents: number;
  payment_method: string;
  is_cancelled?: boolean | null;
};

export function lateExpenseCashCents(lines: readonly LateExpenseMoneyLine[]): number {
  let total = 0;
  for (const line of lines) {
    if (line.is_cancelled === true) continue;
    if (!expensePaymentAffectsDailyCashDrawer(line.payment_method)) continue;
    const amount = Math.floor(Number(line.amount_cents ?? 0));
    if (amount > 0) total += amount;
  }
  return total;
}

/** Contado intacto. El esperado baja solo por el efectivo anotado después. */
export function adjustedCloseAfterLateExpenses(args: {
  expectedCashCents: number;
  countedCashCents: number;
  lateLines: readonly LateExpenseMoneyLine[];
}): {
  lateCashCents: number;
  adjustedExpectedCents: number;
  adjustedDifferenceCents: number;
} {
  const lateCashCents = lateExpenseCashCents(args.lateLines);
  const adjustedExpectedCents = Math.floor(args.expectedCashCents) - lateCashCents;
  return {
    lateCashCents,
    adjustedExpectedCents,
    adjustedDifferenceCents: Math.floor(args.countedCashCents) - adjustedExpectedCents,
  };
}
