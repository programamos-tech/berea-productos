"use client";

import { cancelSupplierInvoicePaymentAction } from "@/app/actions/admin/suppliers";
import { CancelAbonoButton } from "@/components/admin/CancelAbonoButton";

export function SupplierAbonoCancelButton({
  paymentId,
  invoiceId,
  supplierId,
  amountCents,
}: {
  paymentId: string;
  invoiceId: string;
  supplierId: string;
  amountCents: number;
}) {
  return (
    <CancelAbonoButton
      amountCents={amountCents}
      onCancel={(reason) =>
        cancelSupplierInvoicePaymentAction({ paymentId, invoiceId, supplierId, reason })
      }
    />
  );
}
