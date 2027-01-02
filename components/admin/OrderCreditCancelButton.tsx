"use client";

import { cancelOrderCreditPayment } from "@/app/actions/admin/order-credit";
import { CancelAbonoButton } from "@/components/admin/CancelAbonoButton";

export function OrderCreditCancelButton({
  paymentId,
  amountCents,
  canCancel,
}: {
  paymentId: string;
  amountCents: number;
  canCancel: boolean;
}) {
  if (!canCancel) return null;
  return (
    <CancelAbonoButton
      amountCents={amountCents}
      onCancel={(reason) => cancelOrderCreditPayment(paymentId, reason)}
    />
  );
}
