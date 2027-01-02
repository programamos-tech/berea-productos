import type { AccountDebt } from "@/lib/account-billing";
import { prettyReportDayLabel } from "@/lib/admin-report-range";
import { formatCop } from "@/lib/money";
import { panelMutedClass, panelRowClass, panelStrongClass } from "@/lib/panel-styles";
import { monthTitle } from "@/lib/platform-billing";

/** Lo adeudado mes por mes, con el total si hay más de uno. */
export function AccountDebtList({ debts, today }: { debts: AccountDebt[]; today: string }) {
  const total = debts.reduce((sum, debt) => sum + (debt.amountCents ?? 0), 0);
  return (
    <dl className="w-full text-left">
      {debts.map((debt) => (
        <div
          key={debt.month}
          className={`flex items-center justify-between gap-4 py-3 ${panelRowClass}`}
        >
          <dt className={`text-body ${panelStrongClass}`}>
            {monthTitle(debt.month)}
            <span className={`block text-caption ${panelMutedClass}`}>
              {debt.dueDate < today ? "Venció" : "Vence"} el {prettyReportDayLabel(debt.dueDate)}
            </span>
          </dt>
          <dd className={`whitespace-nowrap text-body tabular-nums ${panelStrongClass}`}>
            {formatCop(debt.amountCents ?? 0)}
          </dd>
        </div>
      ))}
      <div className={`flex items-baseline justify-between gap-4 pt-3 ${panelRowClass}`}>
        <dt className={`text-body ${panelMutedClass}`}>Total a pagar</dt>
        <dd className={`whitespace-nowrap text-title font-medium tabular-nums ${panelStrongClass}`}>
          {formatCop(total)}
        </dd>
      </div>
    </dl>
  );
}
