"use client";

import { useFormStatus } from "react-dom";
import { uploadSupplierInvoiceAttachmentAction } from "@/app/actions/admin/suppliers";
import { panelSecondaryBtnClass } from "@/lib/panel-styles";

function UploadField() {
  const { pending } = useFormStatus();
  return (
    <label
      className={`${panelSecondaryBtnClass} w-full cursor-pointer focus-within:ring-1 focus-within:ring-[var(--admin-coral)] ${pending ? "pointer-events-none opacity-50" : ""}`}
    >
      {pending ? "Subiendo…" : "Subir foto o PDF"}
      <input
        name="file"
        type="file"
        accept="image/*,.pdf,application/pdf"
        onChange={(event) => {
          if (event.currentTarget.files?.length) event.currentTarget.form?.requestSubmit();
        }}
        className="sr-only"
      />
    </label>
  );
}

/** Sube el comprobante apenas se elige. */
export function SupplierAttachmentUpload({
  invoiceId,
  supplierId,
}: {
  invoiceId: string;
  supplierId: string;
}) {
  return (
    <form action={uploadSupplierInvoiceAttachmentAction} className="mt-3">
      <input type="hidden" name="invoice_id" value={invoiceId} />
      <input type="hidden" name="supplier_id" value={supplierId} />
      <UploadField />
    </form>
  );
}
