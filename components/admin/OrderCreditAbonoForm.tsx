"use client";

import { registerOrderCreditPaymentAction } from "@/app/actions/admin/order-credit";
import { AbonoButton } from "@/components/admin/AbonoButton";

/** Abono de un cliente a su factura a crédito. */
export function OrderCreditAbonoForm({
  orderId,
  customerName,
  pendingCents,
}: {
  orderId: string;
  customerName?: string;
  pendingCents: number;
}) {
  return (
    <AbonoButton
      action={registerOrderCreditPaymentAction}
      hidden={{ order_id: orderId }}
      owes={customerName ? `${customerName} debe` : "Debe"}
      pendingCents={pendingCents}
      methods={[
        { id: "cash", title: "Efectivo", hint: "Entra a la caja de hoy" },
        { id: "transfer", title: "Transferencia", hint: "No entra a la caja" },
      ]}
      texts={{ amount: "¿Cuánto abonó?", all: "Pagó todo", left: "Queda debiendo" }}
    />
  );
}
