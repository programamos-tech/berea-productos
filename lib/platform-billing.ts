import {
  prettyReportDayLabel,
  prettyYearMonthLabel,
} from "@/lib/admin-report-range";
import { formatCop } from "@/lib/money";
import { PLATFORM_PRODUCT_HOST } from "@/lib/tenancy";

/** Mensualidades que las cuentas le pagan a Berea. Sin acceso a datos: sirve en cliente y servidor. */

/** Días antes del vencimiento en que el cobro aparece y se envía el primer aviso. */
export const CHARGE_LEAD_DAYS = 5;
/** Días después del vencimiento en que se envía el aviso de mora. */
export const OVERDUE_REMINDER_DAYS = 3;

/** Días de plazo que se pueden elegir antes de bloquear una cuenta que no paga. */
export const BLOCK_AFTER_OPTIONS = [1, 3, 5, 8, 15, 30];

/** A dónde le pagan las cuentas a Berea. */
export const BEREA_PAYMENT = { key: "1102867002", bank: "Nu", account: "10889876" } as const;

/** Página donde el cliente ve cómo pagar y sube el comprobante. */
export const ACCOUNT_PAY_PATH = "/admin/pagar";

export const ACCOUNT_PAY_URL = `https://${PLATFORM_PRODUCT_HOST}${ACCOUNT_PAY_PATH}`;

export type ReceiptStatus = "pending" | "approved" | "rejected";

export type ChargeMethod = "transfer" | "cash" | "other";

export const CHARGE_METHODS: { id: ChargeMethod; label: string }[] = [
  { id: "transfer", label: "Transferencia" },
  { id: "cash", label: "Efectivo" },
  { id: "other", label: "Otro" },
];

export type ChargeStatus = "paid" | "voided" | "review" | "overdue" | "pending";
export type ReminderStage = "before" | "due" | "overdue";

export type PlatformPlan = {
  amountCents: number;
  billingDay: number;
  /** `YYYY-MM` del primer cobro. */
  firstMonth: string;
  autoReminders: boolean;
  paused: boolean;
  /** Días después del vencimiento en que se bloquea. Nulo: nunca. */
  blockAfterDays: number | null;
};

export type PlatformCharge = {
  id: string;
  tenantId: string;
  /** `YYYY-MM`. */
  month: string;
  amountCents: number;
  dueDate: string;
  status: ChargeStatus;
  paidOn: string | null;
  method: ChargeMethod | null;
  note: string | null;
  voidReason: string | null;
  /** Último comprobante que subió el cliente. */
  receipt: {
    id: string;
    status: ReceiptStatus;
    createdAt: string;
    rejectReason: string | null;
  } | null;
  lastReminder: { channel: "email" | "whatsapp"; at: string } | null;
};

/** A quién se le cobra. */
export type BillingContact = {
  tenantId: string;
  tradeName: string;
  holderName: string;
  phone: string | null;
  email: string | null;
};

const DAY_MS = 86_400_000;

/** Días de `from` a `to`, ambos `YYYY-MM-DD`. Negativo si `to` ya pasó. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);
}

export function chargeStatus(
  row: { paid_on: string | null; voided_at: string | null; due_date: string },
  today: string,
  receipt: ReceiptStatus | null = null,
): ChargeStatus {
  if (row.voided_at) return "voided";
  if (row.paid_on) return "paid";
  if (receipt === "pending") return "review";
  return row.due_date < today ? "overdue" : "pending";
}

export function chargeMethodLabel(method: ChargeMethod | null): string {
  return CHARGE_METHODS.find((item) => item.id === method)?.label ?? "Otro";
}

/** «Enero de 2027». */
export function monthTitle(month: string): string {
  const label = prettyYearMonthLabel(month);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** «Vence en 3 días», «Venció hace 1 día». */
export function dueLabel(dueDate: string, today: string): string {
  const days = daysBetween(today, dueDate);
  if (days === 0) return "Vence hoy";
  const n = Math.abs(days);
  const unit = n === 1 ? "día" : "días";
  return days > 0 ? `Vence en ${n} ${unit}` : `Venció hace ${n} ${unit}`;
}

/** Qué aviso automático toca hoy. Cada uno se envía una sola vez por cobro. */
export function reminderStageFor(dueDate: string, today: string): ReminderStage | null {
  const days = daysBetween(today, dueDate);
  if (days > CHARGE_LEAD_DAYS) return null;
  if (days > 0) return "before";
  if (days > -OVERDUE_REMINDER_DAYS) return "due";
  return "overdue";
}

/** Texto del aviso, igual para WhatsApp y correo. */
export function reminderText(
  contact: Pick<BillingContact, "tradeName" | "holderName">,
  charge: Pick<PlatformCharge, "month" | "amountCents" | "dueDate">,
  today: string,
): string {
  const first = contact.holderName.trim().split(/\s+/)[0] ?? "";
  const hello = first && contact.holderName !== "Sin titular" ? `Hola, ${first}.` : "Hola.";
  const days = daysBetween(today, charge.dueDate);
  const when =
    days === 0
      ? "vence hoy"
      : `${days > 0 ? "vence" : "venció"} el ${prettyReportDayLabel(charge.dueDate)}`;
  const close =
    days < 0
      ? "Para seguir usando el sistema, paga y sube el comprobante aquí:"
      : "Puedes pagar y subir el comprobante aquí:";
  return `${hello} Te escribimos de Berea. La mensualidad de ${contact.tradeName} de ${prettyYearMonthLabel(charge.month)}, por ${formatCop(charge.amountCents).replace(/\u00a0/g, "")}, ${when}. ${close} ${ACCOUNT_PAY_URL}`;
}

/** Número para wa.me. Un celular colombiano sin indicativo recibe el 57. */
export function whatsappDigits(raw: string | null | undefined): string | null {
  const digits = String(raw ?? "").replace(/\D/g, "");
  if (digits.length === 10 && digits.startsWith("3")) return `57${digits}`;
  return digits.length >= 11 && digits.length <= 15 ? digits : null;
}
