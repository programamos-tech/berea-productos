import type { ReactNode } from "react";
import { CreditProgress, CreditStatus } from "@/components/admin/CreditStatus";
import { dayAndAge } from "@/lib/day-age";
import { formatCop } from "@/lib/money";
import type { OrderCreditUiStatus } from "@/lib/order-credit";
import {
  panelErrorTextClass,
  panelMutedClass,
  panelRowClass,
  panelStrongClass,
} from "@/lib/panel-styles";
import { formatStoreTimeHourMinute } from "@/lib/store-datetime-format";

export type DebtPanelPayment = {
  id: string;
  amountCents: number;
  methodLabel: string;
  paidAt: string | null;
  notes: string | null;
  isCancelled: boolean;
  cancellationReason: string | null;
};

/** Deuda y abonos: lo que debe un cliente o lo que se le debe a un proveedor. */
export function DebtPanel({
  name,
  owesLabel,
  settledLabel,
  paidVerb,
  status,
  totalCents,
  paidCents,
  pendingCents,
  payments,
  action,
  paymentAction,
}: {
  name?: string;
  /** «Debe», «Le debes». */
  owesLabel: string;
  settledLabel: string;
  /** «Abonó», «Abonaste». */
  paidVerb: string;
  status: OrderCreditUiStatus;
  totalCents: number;
  paidCents: number;
  pendingCents: number;
  payments: DebtPanelPayment[];
  action?: ReactNode;
  /** Botón de cada abono vigente. */
  paymentAction?: (payment: DebtPanelPayment) => ReactNode;
}) {
  const owes = status === "pending" && pendingCents > 0;
  return (
    <section
      className={`grid gap-x-14 gap-y-8 pt-6 md:grid-cols-[17rem_minmax(0,1fr)] ${panelRowClass}`}
      aria-label="Deuda y abonos"
    >
      <div className="min-w-0">
        {name ? (
          <p className={`mb-3 break-words text-heading font-medium ${panelStrongClass}`}>
            {name}
          </p>
        ) : null}
        <div className="flex items-baseline justify-between gap-3">
          <h2 className={`text-body ${panelMutedClass}`}>{owes ? owesLabel : settledLabel}</h2>
          <span className={`text-body ${panelStrongClass}`}>
            <CreditStatus status={status} />
          </span>
        </div>
        <p
          className={`mt-1 text-title font-medium tabular-nums ${
            status === "cancelled" ? `line-through ${panelMutedClass}` : panelStrongClass
          }`}
        >
          {formatCop(owes ? pendingCents : totalCents)}
        </p>
        <div className="mt-4">
          <CreditProgress paidCents={paidCents} totalCents={totalCents} />
          <p className={`mt-2 text-caption tabular-nums ${panelMutedClass}`}>
            {paidVerb} {formatCop(paidCents)} de {formatCop(totalCents)}
          </p>
        </div>
        <div className="mt-5 empty:hidden [&>button]:w-full [&>span]:w-full">{action}</div>
      </div>

      <div className="min-w-0">
        <h3 className={`text-heading font-medium ${panelStrongClass}`}>Abonos</h3>
        {payments.length === 0 ? (
          <p className={`mt-3 text-body ${panelMutedClass}`}>Todavía no hay abonos.</p>
        ) : (
          <ul className="mt-3">
            {payments.map((p) => {
              const when = dayAndAge(p.paidAt);
              return (
                <li
                  key={p.id}
                  className={`flex items-center justify-between gap-4 py-3 ${panelRowClass}`}
                >
                  <div className="min-w-0">
                    <p className={`text-body ${panelStrongClass}`}>
                      {when ? when.day : "Sin fecha"}
                      {p.isCancelled ? (
                        <span className={`ml-2.5 text-caption ${panelErrorTextClass}`}>
                          Anulado
                        </span>
                      ) : null}
                    </p>
                    <p className={`break-words text-caption ${panelMutedClass}`}>
                      {[
                        p.methodLabel,
                        when && p.paidAt ? formatStoreTimeHourMinute(p.paidAt) : null,
                        p.notes,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {p.isCancelled && p.cancellationReason ? (
                      <p className={`break-words text-caption ${panelMutedClass}`}>
                        Motivo: {p.cancellationReason}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span
                      className={`text-body font-medium tabular-nums ${
                        p.isCancelled ? `line-through ${panelMutedClass}` : panelStrongClass
                      }`}
                    >
                      {formatCop(p.amountCents)}
                    </span>
                    {p.isCancelled ? null : paymentAction?.(p)}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
