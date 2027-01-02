import Link from "next/link";
import { DebtPanel } from "@/components/admin/DebtPanel";
import { OrderCreditAbonoForm } from "@/components/admin/OrderCreditAbonoForm";
import { OrderCreditCancelButton } from "@/components/admin/OrderCreditCancelButton";
import {
  orderCreditPaymentMethodLabel,
  orderCreditPendingCents,
  orderCreditUiStatus,
  sumOrderCreditPaidCents,
  type OrderCreditPayment,
} from "@/lib/order-credit";
import { panelLinkClass, panelPrimaryBtnClass } from "@/lib/panel-styles";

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
    <DebtPanel
      name={variant === "full" ? customerName : undefined}
      owesLabel="Debe"
      settledLabel="Crédito"
      paidVerb="Abonó"
      status={uiStatus}
      totalCents={totalCents}
      paidCents={paidCents}
      pendingCents={pendingCents}
      payments={payments.map((p) => ({
        ...p,
        methodLabel: orderCreditPaymentMethodLabel(p.paymentMethod),
      }))}
      action={
        variant === "summary" && canViewCredits ? (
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
        ) : null
      }
      paymentAction={
        readOnly || orderStatus === "cancelled"
          ? undefined
          : (p) => (
              <OrderCreditCancelButton
                paymentId={p.id}
                amountCents={p.amountCents}
                canCancel={canRegister}
              />
            )
      }
    />
  );
}
