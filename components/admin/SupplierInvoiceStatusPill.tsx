import { StatusDot } from "@/components/admin/StatusDot";
import {
  supplierInvoiceStatusBadge,
  supplierInvoiceUiStatus,
} from "@/lib/supplier-invoices";

export function SupplierInvoiceStatusPill({
  totalCents,
  paidCents,
  isCancelled,
}: {
  totalCents: number;
  paidCents: number;
  isCancelled: boolean;
}) {
  const st = supplierInvoiceUiStatus(totalCents, paidCents, isCancelled);
  return (
    <StatusDot
      tone={st === "paid" ? "green" : st === "cancelled" ? "red" : "amber"}
    >
      {supplierInvoiceStatusBadge(st).label}
    </StatusDot>
  );
}
