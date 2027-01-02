"use client";

import { registerSupplierInvoicePaymentAction } from "@/app/actions/admin/suppliers";
import { AbonoButton } from "@/components/admin/AbonoButton";

/** Abono de la tienda a una orden de compra. Queda también como egreso. */
export function SupplierAbonoForm({
  invoiceId,
  supplierId,
  supplierName,
  pendingCents,
}: {
  invoiceId: string;
  supplierId: string;
  supplierName: string;
  pendingCents: number;
}) {
  return (
    <AbonoButton
      action={registerSupplierInvoicePaymentAction}
      hidden={{ invoice_id: invoiceId, supplier_id: supplierId }}
      owes={`Le debes a ${supplierName}`}
      pendingCents={pendingCents}
      methods={[
        { id: "transferencia", title: "Transferencia", hint: "No sale de la caja" },
        { id: "efectivo", title: "Efectivo", hint: "Sale de la caja de hoy" },
        { id: "cheque", title: "Cheque", hint: "No sale de la caja" },
        { id: "otro", title: "Otro", hint: "No sale de la caja" },
      ]}
      texts={{ amount: "¿Cuánto abonaste?", all: "Pagué todo", left: "Quedas debiendo" }}
    />
  );
}
