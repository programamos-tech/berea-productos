import type { AdminActivityAction } from "@/lib/admin-activity-log";
import { expensePaymentMethodLabel } from "@/lib/expenses-constants";
import {
  parseActivityStockTrace,
  stockTraceSummaryLabel,
} from "@/lib/activity-log-stock";

function num(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function str(v: unknown): string | null {
  if (v == null) return null;
  const s = String(v).trim();
  return s.length > 0 ? s : null;
}

export function formatMoneyCOP(cents: number): string {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

function paymentMethodLabel(raw: string): string {
  switch (raw) {
    case "cash":
      return "Efectivo";
    case "transfer":
      return "Transferencia";
    case "card":
      return "Datáfono";
    case "mixed":
      return "Mixto";
    case "credit":
      return "Crédito";
    default:
      return raw;
  }
}

function stockLocationLabel(loc: string): string {
  return loc === "warehouse" ? "Depósito" : "Tienda (local)";
}

function movementModeLabel(mode: string): string {
  return mode === "add" ? "Suma al existente" : "Reemplazar valor";
}

export type ActivityDetailRow = { label: string; value: string };

/**
 * Filas de detalle derivadas del `metadata` guardado al registrar la actividad.
 */
export function getActivityDetailRows(
  action: AdminActivityAction,
  metadata: Record<string, unknown> | null | undefined,
): ActivityDetailRow[] {
  const m = metadata ?? {};
  const rows: ActivityDetailRow[] = [];

  const source = str(m.source);
  if (source === "pos_quick") {
    rows.push({ label: "Origen", value: "Alta rápida desde facturación" });
  } else if (source === "form") {
    rows.push({ label: "Origen", value: "Formulario de clientes" });
  }

  if (action === "customer_created" || action === "customer_updated") {
    const doc = str(m.document_id);
    if (doc) rows.push({ label: "Documento", value: doc });
    const em = str(m.email);
    if (em) rows.push({ label: "Correo", value: em });
    const ph = str(m.phone);
    if (ph) rows.push({ label: "Teléfono", value: ph });
  }

  const price = num(m.price_cents);
  if (price != null && price >= 0) {
    rows.push({ label: "Precio venta", value: formatMoneyCOP(price) });
  }

  const wh = num(m.stock_warehouse);
  const loc = num(m.stock_local);
  if (wh != null || loc != null) {
    if (wh != null) rows.push({ label: "Stock depósito", value: String(wh) });
    if (loc != null) rows.push({ label: "Stock tienda", value: String(loc) });
  }

  if (action === "stock_adjusted") {
    const location = str(m.location);
    if (location) {
      rows.push({ label: "Ubicación", value: stockLocationLabel(location) });
    }
    const mode = str(m.movement_mode);
    if (mode) {
      rows.push({ label: "Modo", value: movementModeLabel(mode) });
    }
    const qty = num(m.quantity);
    if (qty != null) rows.push({ label: "Cantidad (operación)", value: String(qty) });
    const pl = num(m.previous_local);
    const pw = num(m.previous_warehouse);
    const nl = num(m.next_local);
    const nw = num(m.next_warehouse);
    if (pl != null && nl != null) {
      rows.push({ label: "Stock tienda", value: `${pl} → ${nl}` });
    }
    if (pw != null && nw != null) {
      rows.push({ label: "Stock depósito", value: `${pw} → ${nw}` });
    }
  }

  if (action === "stock_transferred") {
    const fromName = str(m.from_branch_name);
    const toName = str(m.to_branch_name);
    if (fromName && toName) {
      rows.push({ label: "Ruta", value: `${fromName} → ${toName}` });
    }
    const dir = str(m.direction);
    if (dir === "local_to_warehouse") {
      rows.push({ label: "Sentido", value: "Tienda → depósito" });
    } else if (dir === "warehouse_to_local") {
      rows.push({ label: "Sentido", value: "Depósito → tienda" });
    }
    const qty = num(m.quantity);
    if (qty != null) rows.push({ label: "Unidades", value: String(qty) });
    const pl = num(m.previous_local);
    const pw = num(m.previous_warehouse);
    const nl = num(m.next_local);
    const nw = num(m.next_warehouse);
    if (pl != null && nl != null) {
      rows.push({ label: "Stock tienda", value: `${pl} → ${nl}` });
    }
    if (pw != null && nw != null) {
      rows.push({ label: "Stock depósito", value: `${pw} → ${nw}` });
    }
  }

  if (action === "sale_created") {
    const total = num(m.total_cents);
    if (total != null) {
      rows.push({ label: "Total", value: formatMoneyCOP(total) });
    }
    const pm = str(m.payment_method);
    if (pm) rows.push({ label: "Pago", value: paymentMethodLabel(pm) });
    const mixedCash = num(m.mixed_cash_cents);
    const mixedTransfer = num(m.mixed_transfer_cents);
    if (pm === "mixed" && mixedCash != null && mixedTransfer != null) {
      rows.push({ label: "Efectivo (mixto)", value: formatMoneyCOP(mixedCash) });
      rows.push({
        label:
          str(m.mixed_electronic_method) === "card"
            ? "Datáfono (mixto)"
            : "Transferencia (mixto)",
        value: formatMoneyCOP(mixedTransfer),
      });
    }
    const creditCash = num(m.credit_cash_cents);
    const creditTransfer = num(m.credit_transfer_cents);
    if (pm === "credit") {
      if (creditCash != null && creditCash > 0) {
        rows.push({ label: "Abono efectivo", value: formatMoneyCOP(creditCash) });
      }
      if (creditTransfer != null && creditTransfer > 0) {
        rows.push({
          label: "Abono transferencia",
          value: formatMoneyCOP(creditTransfer),
        });
      }
    }
    const lines = num(m.line_items);
    if (lines != null) rows.push({ label: "Líneas en factura", value: String(lines) });
    const cid = str(m.customer_id);
    if (cid) {
      rows.push({
        label: "ID cliente",
        value: cid.slice(0, 8) + "…",
      });
    }
    const stockTrace = parseActivityStockTrace(m);
    if (stockTrace) {
      rows.push({ label: "Stock", value: stockTraceSummaryLabel(stockTrace) });
    }
  }

  if (action === "sale_cancelled") {
    const reason = str(m.cancellation_reason);
    if (reason) {
      rows.push({ label: "Motivo", value: reason });
    }
    const stockTrace = parseActivityStockTrace(m);
    if (stockTrace) {
      rows.push({ label: "Stock", value: stockTraceSummaryLabel(stockTrace) });
    }
  }

  if (action === "credit_payment") {
    const amount = num(m.amount_cents);
    if (amount != null) {
      rows.push({ label: "Abono", value: formatMoneyCOP(amount) });
    }
    const pm = str(m.payment_method);
    if (pm) rows.push({ label: "Método", value: paymentMethodLabel(pm) });
    const pending = num(m.pending_cents);
    if (pending != null) {
      rows.push({ label: "Pendiente", value: formatMoneyCOP(pending) });
    }
    const notes = str(m.notes);
    if (notes) rows.push({ label: "Notas", value: notes });
  }

  if (action === "credit_payment_cancelled") {
    const amount = num(m.amount_cents);
    if (amount != null) {
      rows.push({ label: "Abono anulado", value: formatMoneyCOP(amount) });
    }
    const pm = str(m.payment_method);
    if (pm) rows.push({ label: "Método", value: paymentMethodLabel(pm) });
    const reason = str(m.cancellation_reason);
    if (reason) rows.push({ label: "Motivo", value: reason });
  }

  if (action === "cash_session_opened" || action === "cash_session_closed") {
    const day = str(m.business_day);
    if (day) rows.push({ label: "Día", value: day });
    const float = num(m.opening_float_cents);
    if (float != null) rows.push({ label: "Efectivo día anterior", value: formatMoneyCOP(float) });
    if (action === "cash_session_closed") {
      const expected = num(m.expected_cash_cents);
      const counted = num(m.counted_cash_cents);
      const diff = num(m.cash_difference_cents);
      if (expected != null) rows.push({ label: "Efectivo esperado", value: formatMoneyCOP(expected) });
      if (counted != null) rows.push({ label: "Efectivo contado", value: formatMoneyCOP(counted) });
      if (diff != null) {
        rows.push({
          label: "Diferencia",
          value:
            diff === 0
              ? "Cuadró"
              : diff > 0
                ? `Sobrante ${formatMoneyCOP(diff)}`
                : `Faltante ${formatMoneyCOP(Math.abs(diff))}`,
        });
      }
      const units = num(m.units_sold);
      if (units != null) rows.push({ label: "Unidades vendidas", value: String(units) });
    }
  }

  if (action === "cash_session_late_expense") {
    const day = str(m.business_day);
    if (day) rows.push({ label: "Día", value: day });
    const concept = str(m.concept);
    if (concept) rows.push({ label: "Concepto", value: concept });
    const amount = num(m.amount_cents);
    if (amount != null) rows.push({ label: "Monto", value: formatMoneyCOP(amount) });
    const pm = str(m.payment_method);
    if (pm) rows.push({ label: "Medio", value: expensePaymentMethodLabel(pm) });
    const reason = str(m.reason);
    if (reason) rows.push({ label: "Motivo", value: reason });
    const adjusted = num(m.adjusted_difference_after_cents);
    if (adjusted != null) {
      rows.push({
        label: "Diferencia ajustada",
        value:
          adjusted === 0
            ? "Cuadra"
            : adjusted > 0
              ? `Sobrante ${formatMoneyCOP(adjusted)}`
              : `Faltante ${formatMoneyCOP(Math.abs(adjusted))}`,
      });
    }
  }

  return rows;
}
