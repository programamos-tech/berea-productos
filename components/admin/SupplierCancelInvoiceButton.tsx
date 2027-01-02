"use client";

import { cancelSupplierInvoiceAction } from "@/app/actions/admin/suppliers";

export function SupplierCancelInvoiceButton({
  supplierId,
  invoiceId,
  disabled,
}: {
  supplierId: string;
  invoiceId: string;
  disabled?: boolean;
}) {
  return (
    <form
      action={cancelSupplierInvoiceAction}
      onSubmit={(e) => {
        if (!confirm("¿Anular esta orden? No se podrán registrar nuevos abonos.")) {
          e.preventDefault();
        }
      }}
    >
      <input type="hidden" name="supplier_id" value={supplierId} />
      <input type="hidden" name="invoice_id" value={invoiceId} />
      <button
        type="submit"
        disabled={disabled}
        className="inline-flex w-full border border-zinc-300 bg-white font-medium text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)] hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-950 dark:hover:bg-zinc-800 h-11 items-center justify-center rounded-lg px-4 text-[15px] transition-colors"
      >
        Anular orden
      </button>
    </form>
  );
}
