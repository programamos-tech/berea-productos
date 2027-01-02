import Link from "next/link";
import { OrderCreditAbonoForm } from "@/components/admin/OrderCreditAbonoForm";
import { OrderCreditCancelButton } from "@/components/admin/OrderCreditCancelButton";
import { StatusDot } from "@/components/admin/StatusDot";
import { formatCop } from "@/lib/money";
import {
  orderCreditPaymentMethodLabel,
  orderCreditPendingCents,
  orderCreditUiStatus,
  orderCreditUiStatusBadge,
  sumOrderCreditPaidCents,
  type OrderCreditPayment,
} from "@/lib/order-credit";
import {
  panelErrorTextClass,
  panelLinkClass,
  panelMutedClass,
  panelPrimaryBtnClass,
  panelRowClass,
  panelSectionTitleClass,
  panelStrongClass
} from "@/lib/panel-styles";
import { formatStoreDateTime } from "@/lib/store-datetime-format";

function creditErrorMessage(code: string | undefined): string | null {
  switch (code) {
    case "abono":
      return "Revisa el monto y el método del abono.";
    case "overpay":
      return "El abono no puede ser mayor al saldo pendiente.";
    case "paid":
      return "Esta factura ya no tiene saldo pendiente.";
    case "cancelled":
      return "No se puede abonar una factura anulada.";
    case "not_credit":
      return "Esta factura no es a crédito.";
    case "missing":
      return "No se encontró la factura.";
    case "db":
      return "No se pudo guardar el abono. Intenta de nuevo.";
    default:
      return null;
  }
}

export function OrderCreditPanel({
  orderId,
  totalCents,
  orderStatus,
  payments,
  canRegister,
  variant = "full",
  errorCode,
  canViewCredits = true,
  readOnly = false,
}: {
  orderId: string;
  totalCents: number;
  orderStatus: string;
  payments: OrderCreditPayment[];
  canRegister: boolean;
  variant?: "full" | "summary";
  errorCode?: string | null;
  canViewCredits?: boolean;
  /** Muestra el botón de abono sin dejar registrarlo. */
  readOnly?: boolean;
}) {
  const paidCents = sumOrderCreditPaidCents(payments);
  const pendingCents = orderCreditPendingCents(totalCents, paidCents);
  const uiStatus = orderCreditUiStatus({
    orderStatus,
    pendingCents,
  });
  const badge = orderCreditUiStatusBadge(uiStatus);
  const errorMessage = creditErrorMessage(errorCode ?? undefined);
  const figures = [
    { label: "Total", cents: totalCents },
    { label: "Pagado", cents: paidCents },
    { label: "Pendiente", cents: pendingCents },
  ];

  return (
    <section className={`pt-7 ${panelRowClass}`} aria-label="Crédito">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <h2 className={panelSectionTitleClass}>Crédito</h2>
          <span className={`text-[15px] ${panelStrongClass}`}>
            <StatusDot
              tone={
                uiStatus === "paid" ? "green" : uiStatus === "cancelled" ? "red" : "amber"
              }
            >
              {badge.label}
            </StatusDot>
          </span>
        </div>
        {variant === "summary" && canViewCredits ? (
          <Link
            href={`/admin/creditos/${orderId}`}
            className={`text-[15px] ${panelLinkClass}`}
          >
            Ver en Créditos
          </Link>
        ) : readOnly && pendingCents > 0 && uiStatus === "pending" ? (
          <span className={`${panelPrimaryBtnClass} h-11 cursor-default !text-[15px] opacity-80 hover:bg-[var(--admin-coral)]`}>
            Registrar abono
          </span>
        ) : canRegister && pendingCents > 0 && uiStatus === "pending" ? (
          <OrderCreditAbonoForm orderId={orderId} pendingCents={pendingCents} />
        ) : null}
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-x-8 gap-y-5 sm:max-w-2xl sm:grid-cols-3">
        {figures.map((f) => (
          <div key={f.label}>
            <dt className={`text-[15px] ${panelMutedClass}`}>{f.label}</dt>
            <dd className={`mt-1 text-[22px] font-medium leading-tight ${panelStrongClass}`}>
              {formatCop(f.cents)}
            </dd>
          </div>
        ))}
      </dl>

      {errorMessage ? (
        <p className={`mt-3 text-[15px] ${panelErrorTextClass}`} role="alert">
          {errorMessage}
        </p>
      ) : null}

      <div className="mt-7">
        <h3 className={`text-[15px] ${panelMutedClass}`}>Abonos</h3>
          {payments.length === 0 ? (
            <p className={`mt-2 text-[15px] ${panelStrongClass}`}>Todavía no hay abonos.</p>
          ) : (
            <ul className="mt-2">
              {payments.map((p) => (
                <li
                  key={p.id}
                  className={`flex items-start justify-between gap-2 py-3 text-[15px] ${panelRowClass}`}
                >
                  <div className="min-w-0">
                    <p
                      className={`font-medium ${
                        p.isCancelled
                          ? `line-through ${panelMutedClass}`
                          : panelStrongClass
                      }`}
                    >
                      {formatCop(p.amountCents)}
                      {p.isCancelled ? (
                        <span className={`ml-2 inline-block text-sm font-normal ${panelErrorTextClass}`}>
                          Anulado
                        </span>
                      ) : null}
                    </p>
                    <p className={`text-sm ${panelMutedClass}`}>
                      {orderCreditPaymentMethodLabel(p.paymentMethod)}
                      {p.paidAt
                        ? ` · ${formatStoreDateTime(p.paidAt, {
                            day: "numeric",
                            month: "short",
                            hour: "numeric",
                            minute: "2-digit",
                          })}`
                        : null}
                    </p>
                    {p.notes ? (
                      <p className={`mt-0.5 break-words text-sm ${panelMutedClass}`}>{p.notes}</p>
                    ) : null}
                    {p.isCancelled && p.cancellationReason ? (
                      <p className={`mt-0.5 break-words text-sm ${panelErrorTextClass}`}>
                        Motivo: {p.cancellationReason}
                      </p>
                    ) : null}
                  </div>
                  {!readOnly && !p.isCancelled && orderStatus !== "cancelled" ? (
                    <OrderCreditCancelButton
                      paymentId={p.id}
                      amountCents={p.amountCents}
                      canCancel={canRegister}
                    />
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
    </section>
  );
}
