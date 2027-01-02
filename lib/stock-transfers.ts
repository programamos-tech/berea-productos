import {
  prettyReportDayLabel,
  reportCalendarDayKeyFromIso,
} from "@/lib/admin-report-range";
import { formatStoreDateTime } from "@/lib/store-datetime-format";

/** Productos distintos que admite un traslado (también lo exige la base). */
export const STOCK_TRANSFER_MAX_LINES = 40;

export const STOCK_TRANSFER_STATUSES = [
  "in_transit",
  "received",
  "cancelled",
] as const;

export type StockTransferStatus = (typeof STOCK_TRANSFER_STATUSES)[number];

export function isStockTransferStatus(
  raw: string | null | undefined,
): raw is StockTransferStatus {
  return (
    raw === "in_transit" || raw === "received" || raw === "cancelled"
  );
}

export function stockTransferStatusLabel(status: StockTransferStatus): string {
  if (status === "in_transit") return "En camino";
  if (status === "received") return "Recibido";
  return "Anulado";
}

/** Código visible, estable: TRF-20261006-0841. */
export function stockTransferCode(id: string, sentAt: string): string {
  const date = new Date(sentAt);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value ?? "0000";
  const month = parts.find((part) => part.type === "month")?.value ?? "00";
  const day = parts.find((part) => part.type === "day")?.value ?? "00";
  const serial = String(parseInt(id.replace(/-/g, "").slice(0, 4), 16) % 10000).padStart(4, "0");
  return `TRF-${year}${month}${day}-${serial}`;
}

/** «2 de enero» (con el año si no es el de `today`) y, aparte, la hora. */
export function stockTransferWhen(
  iso: string,
  today: string,
): { day: string; time: string } {
  const ymd = reportCalendarDayKeyFromIso(iso);
  const year = ymd.slice(0, 4);
  return {
    day: `${prettyReportDayLabel(ymd)}${year === today.slice(0, 4) ? "" : ` de ${year}`}`,
    time: formatStoreDateTime(iso, {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }),
  };
}

export function stockTransferErrorMessage(raw: string | null | undefined): string {
  const msg = String(raw ?? "");
  const insufficient = msg.match(/insufficient_stock:([^\n]+)/);
  if (insufficient?.[1]) {
    return `No hay suficiente stock de ${insufficient[1].trim()} en la sucursal de origen.`;
  }
  if (msg.includes("already_closed")) {
    return "Ese traslado ya se recibió o se anuló.";
  }
  if (msg.includes("note_required")) {
    return "Escribe la nota para anular el traslado.";
  }
  if (msg.includes("nothing_received")) {
    return "Si no llegó ninguna unidad, anula el traslado.";
  }
  if (msg.includes("not_allowed")) {
    return "No puedes confirmar este traslado.";
  }
  if (msg.includes("invalid_transfer") || msg.includes("product_not_found")) {
    return "Revisa las sucursales y las unidades recibidas.";
  }
  return "No se pudo guardar el traslado.";
}
