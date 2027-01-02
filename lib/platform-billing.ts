import {
  prettyReportDayLabel,
  prettyYearMonthLabel,
} from "@/lib/admin-report-range";
import { formatCop } from "@/lib/money";

/** Mensualidades que las cuentas le pagan a Berea. Sin acceso a datos: sirve en cliente y servidor. */

/** Días antes del vencimiento en que el cobro aparece y se envía el primer aviso. */
export const CHARGE_LEAD_DAYS = 5;
/** Días después del vencimiento en que se envía el aviso de mora. */
export const OVERDUE_REMINDER_DAYS = 3;

export type ChargeMethod = "transfer" | "cash" | "other";

export const CHARGE_METHODS: { id: ChargeMethod; label: string }[] = [
  { id: "transfer", label: "Transferencia" },
  { id: "cash", label: "Efectivo" },
  { id: "other", label: "Otro" },
];

export type ChargeStatus = "paid" | "voided" | "overdue" | "pending";
export type ReminderStage = "before" | "due" | "overdue";

export type PlatformPlan = {
  amountCents: number;
  billingDay: number;
  /** `YYYY-MM` del primer cobro. */
  firstMonth: string;
  autoReminders: boolean;
  paused: boolean;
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
): ChargeStatus {
  if (row.voided_at) return "voided";
  if (row.paid_on) return "paid";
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
      ? "Si ya pagaste, envíanos el comprobante por aquí."
      : "Cuando pagues, envíanos el comprobante por aquí.";
  return `${hello} Te escribimos de Berea. La mensualidad de ${contact.tradeName} de ${prettyYearMonthLabel(charge.month)}, por ${formatCop(charge.amountCents).replace(/\u00a0/g, "")}, ${when}. ${close}`;
}

/** Número para wa.me. Un celular colombiano sin indicativo recibe el 57. */
export function whatsappDigits(raw: string | null | undefined): string | null {
  const digits = String(raw ?? "").replace(/\D/g, "");
  if (digits.length === 10 && digits.startsWith("3")) return `57${digits}`;
  return digits.length >= 11 && digits.length <= 15 ? digits : null;
}
