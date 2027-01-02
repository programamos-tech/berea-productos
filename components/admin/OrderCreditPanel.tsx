import Link from "next/link";
import { CreditProgress, CreditStatus } from "@/components/admin/CreditStatus";
import { OrderCreditAbonoForm } from "@/components/admin/OrderCreditAbonoForm";
import { OrderCreditCancelButton } from "@/components/admin/OrderCreditCancelButton";
import { dayAndAge } from "@/lib/day-age";
import { formatCop } from "@/lib/money";
import {
  orderCreditPaymentMethodLabel,
  orderCreditPendingCents,
  orderCreditUiStatus,
  sumOrderCreditPaidCents,
  type OrderCreditPayment,
} from "@/lib/order-credit";
import {
  panelErrorTextClass,
  panelLinkClass,
  panelMutedClass,
  panelPrimaryBtnClass,
  panelRowClass,
  panelStrongClass,
} from "@/lib/panel-styles";
import { formatStoreTimeHourMinute } from "@/lib/store-datetime-format";

export function OrderCreditPanel({
  orderId,
  customerName,
  totalCents,
  orderStatus,
  payments,
  canRegister,
  variant = "full",
  canViewCredits = true,
  readOnly = false,
}: {
  orderId: string;
  customerName?: string;
  totalCents: number;
  orderStatus: string;
  payments: OrderCreditPayment[];
  canRegister: boolean;
  variant?: "full" | "summary";
  canViewCredits?: boolean;
  /** Muestra el botón de abono sin dejar registrarlo. */
  readOnly?: boolean;
}) {
  const paidCents = sumOrderCreditPaidCents(payments);
  const pendingCents = orderCreditPendingCents(totalCents, paidCents);
  const uiStatus = orderCreditUiStatus({ orderStatus, pendingCents });
  const owes = uiStatus === "pending" && pendingCents > 0;

  return (
    <section
      className={`grid gap-x-14 gap-y-8 pt-6 md:grid-cols-[17rem_minmax(0,1fr)] ${panelRowClass}`}
      aria-label="Crédito"
    >
      <div className="min-w-0">
        {variant === "full" && customerName ? (
          <p className={`mb-3 break-words text-heading font-medium ${panelStrongClass}`}>
            {customerName}
          </p>
        ) : null}
        <div className="flex items-baseline justify-between gap-3">
          <h2 className={`text-body ${panelMutedClass}`}>
            {owes ? "Debe" : "Crédito"}
          </h2>
          <span className={`text-body ${panelStrongClass}`}>
            <CreditStatus status={uiStatus} />
          </span>
        </div>
        <p
          className={`mt-1 text-title font-medium tabular-nums ${
            uiStatus === "cancelled" ? `line-through ${panelMutedClass}` : panelStrongClass
          }`}
        >
          {formatCop(owes ? pendingCents : totalCents)}
        </p>
        <div className="mt-4">
          <CreditProgress paidCents={paidCents} totalCents={totalCents} />
          <p className={`mt-2 text-caption tabular-nums ${panelMutedClass}`}>
            Abonó {formatCop(paidCents)} de {formatCop(totalCents)}
          </p>
        </div>
        <div className="mt-5 empty:hidden [&>button]:w-full [&>span]:w-full">
          {variant === "summary" && canViewCredits ? (
            <Link
              href={`/admin/creditos/${orderId}`}
              className={`inline-flex min-h-11 items-center text-body ${panelLinkClass}`}
            >
              Ver en Créditos
            </Link>
          ) : readOnly && owes ? (
            <span
              className={`${panelPrimaryBtnClass} h-11 cursor-default opacity-80 hover:bg-[var(--admin-coral)]`}
            >
              Registrar abono
            </span>
          ) : canRegister && owes ? (
            <OrderCreditAbonoForm
              orderId={orderId}
              customerName={customerName}
              pendingCents={pendingCents}
            />
          ) : null}
        </div>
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
                        orderCreditPaymentMethodLabel(p.paymentMethod),
                        when ? formatStoreTimeHourMinute(p.paidAt) : null,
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
                        p.isCancelled
                          ? `line-through ${panelMutedClass}`
                          : panelStrongClass
                      }`}
                    >
                      {formatCop(p.amountCents)}
                    </span>
                    {!readOnly && !p.isCancelled && orderStatus !== "cancelled" ? (
                      <OrderCreditCancelButton
                        paymentId={p.id}
                        amountCents={p.amountCents}
                        canCancel={canRegister}
                      />
                    ) : null}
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
