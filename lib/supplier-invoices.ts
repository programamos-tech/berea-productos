import { prettyReportDayLabel, todayYmdInReportStore } from "@/lib/admin-report-range";

/** Folio legible tipo FV-YYYYMMDD-XXXXXXXX (8 hex del id). */
export function supplierInvoiceFolioFromId(createdAtIso: string, id: string): string {
  const d = new Date(createdAtIso);
  const ymd = Number.isNaN(d.getTime())
    ? new Date().toISOString().slice(0, 10).replace(/-/g, "")
    : d.toISOString().slice(0, 10).replace(/-/g, "");
  const short = id.replace(/-/g, "").slice(0, 8).toUpperCase();
  return `FV-${ymd}-${short}`;
}

/** IVA estándar compras CO (19%). */
export const DEFAULT_SUPPLIER_VAT_BPS = 1900;

/** Subtotal sin IVA (centavos). */
export function supplierLineNetCents(quantity: number, unitPriceCents: number): number {
  const q = Math.max(0, Math.floor(quantity));
  const u = Math.max(0, Math.floor(unitPriceCents));
  return q * u;
}

/** IVA de la línea en centavos (redondeo al entero más cercano). */
export function supplierLineVatCents(netCents: number, vatRateBps: number): number {
  const rate = Math.max(0, Math.min(10000, Math.floor(vatRateBps)));
  if (rate <= 0 || netCents <= 0) return 0;
  return Math.round((netCents * rate) / 10000);
}

/** Total línea con IVA (neto + IVA). */
export function supplierLineGrossCents(netCents: number, vatRateBps: number): number {
  return netCents + supplierLineVatCents(netCents, vatRateBps);
}

/** Usa fecha de emisión `YYYY-MM-DD` + id del pedido (UUID). */
export function supplierInvoiceFolioFromIssueDate(issueDateYmd: string, id: string): string {
  const ymd = /^\d{4}-\d{2}-\d{2}$/.test(issueDateYmd)
    ? issueDateYmd.replace(/-/g, "")
    : new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const short = id.replace(/-/g, "").slice(0, 8).toUpperCase();
  return `FV-${ymd}-${short}`;
}

export type SupplierInvoiceUiStatus = "paid" | "pending" | "cancelled";

export type SupplierReceiptStatus = "sent" | "receiving" | "received";

export const SUPPLIER_RECEIPT_STATUSES: SupplierReceiptStatus[] = [
  "sent",
  "receiving",
  "received",
];

export function isSupplierReceiptStatus(value: string): value is SupplierReceiptStatus {
  return (SUPPLIER_RECEIPT_STATUSES as string[]).includes(value);
}

export function supplierInvoiceUiStatus(
  totalCents: number,
  paidCents: number,
  isCancelled: boolean,
): SupplierInvoiceUiStatus {
  if (isCancelled) return "cancelled";
  const pending = Math.max(0, totalCents - paidCents);
  if (pending <= 0 && totalCents >= 0) return "paid";
  return "pending";
}

/** `2026-12-03` → «3 de diciembre», con el año si no es el actual. */
export function supplierOrderDayLabel(issueDate: unknown): string {
  const ymd = typeof issueDate === "string" ? issueDate.slice(0, 10) : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return "Sin fecha";
  const year = ymd.slice(0, 4);
  const day = prettyReportDayLabel(ymd);
  return year === todayYmdInReportStore().slice(0, 4) ? day : `${day} de ${year}`;
}
