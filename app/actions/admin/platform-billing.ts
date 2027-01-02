"use server";

import { revalidatePath } from "next/cache";
import {
  isValidYearMonth,
  isValidYmd,
  prettyYearMonthLabel,
  todayYmdInReportStore,
} from "@/lib/admin-report-range";
import { formatCop } from "@/lib/money";
import { CHARGE_METHODS } from "@/lib/platform-billing";
import { ensurePlatformCharges } from "@/lib/platform-data";
import { isActingTenantId as isUuid } from "@/lib/platform-operator";
import { logPlatformEvent, requirePlatformOperator } from "@/lib/platform-operator-actions";

export type PlatformFormState = { error: string | null; saved: number };

const RETRY = "No se pudo guardar. Inténtalo otra vez.";

function refresh() {
  revalidatePath("/admin/cuentas", "layout");
}

/** Último día del mes si el mes no llega al día de cobro. */
function dueDateFor(period: string, billingDay: number): string {
  const [year, month] = period.split("-").map(Number);
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${period.slice(0, 7)}-${String(Math.min(billingDay, last)).padStart(2, "0")}`;
}

export async function savePlatformPlanAction(
  prev: PlatformFormState,
  formData: FormData,
): Promise<PlatformFormState> {
  const { session, service } = await requirePlatformOperator();
  const fail = (error: string) => ({ error, saved: prev.saved });
  const tenantId = String(formData.get("tenant_id") ?? "");
  const amount = Math.floor(Number(String(formData.get("amount_cents") ?? "").replace(/\D/g, "")));
  const billingDay = Math.floor(Number(formData.get("billing_day")));
  const firstMonth = String(formData.get("first_month") ?? "");
  const paused = formData.get("paused") === "1";
  const autoReminders = formData.get("auto_reminders") === "1";
  if (!isUuid(tenantId)) return fail(RETRY);
  if (!(amount > 0)) return fail("Escribe cuánto paga al mes.");
  if (!(billingDay >= 1 && billingDay <= 31)) return fail("El día de pago va del 1 al 31.");
  if (!isValidYearMonth(firstMonth)) return fail("Elige desde qué mes se cobra.");

  const { error } = await service.from("platform_plans").upsert({
    tenant_id: tenantId,
    amount_cents: amount,
    billing_day: billingDay,
    first_period: `${firstMonth}-01`,
    auto_reminders: autoReminders,
    paused,
    updated_at: new Date().toISOString(),
  });
  if (error) {
    console.error("[plataforma] mensualidad:", error.message);
    return fail(RETRY);
  }

  // Los cobros que todavía no vencen toman el valor y el día nuevos.
  const today = todayYmdInReportStore();
  const { data: open } = await service
    .from("platform_charges")
    .select("id, period")
    .eq("tenant_id", tenantId)
    .is("paid_on", null)
    .is("voided_at", null)
    .gte("due_date", today);
  for (const charge of open ?? []) {
    const { error: chargeError } = await service
      .from("platform_charges")
      .update({
        amount_cents: amount,
        due_date: dueDateFor(String(charge.period), billingDay),
      })
      .eq("id", charge.id)
      .is("paid_on", null);
    if (chargeError) console.error("[plataforma] cobro:", chargeError.message);
  }
  try {
    await ensurePlatformCharges(service, today);
  } catch (e) {
    // Se vuelven a crear al abrir Pagos y en la tarea diaria.
    console.error(e);
  }

  await logPlatformEvent(service, {
    tenantId,
    actorId: session.userId,
    summary: paused
      ? "Pausó los cobros"
      : `Mensualidad de ${formatCop(amount)}, el día ${billingDay} de cada mes`,
  });
  refresh();
  return { error: null, saved: prev.saved + 1 };
}

export async function payPlatformChargeAction(
  prev: PlatformFormState,
  formData: FormData,
): Promise<PlatformFormState> {
  const { session, service } = await requirePlatformOperator();
  const fail = (error: string) => ({ error, saved: prev.saved });
  const id = String(formData.get("charge_id") ?? "");
  const paidOn = String(formData.get("paid_on") ?? "").slice(0, 10);
  const method = String(formData.get("method") ?? "");
  const note = String(formData.get("note") ?? "").trim() || null;
  if (!isUuid(id) || !CHARGE_METHODS.some((item) => item.id === method)) return fail(RETRY);
  if (!isValidYmd(paidOn) || paidOn > todayYmdInReportStore()) {
    return fail("La fecha del pago no puede ser después de hoy.");
  }

  const { data, error } = await service
    .from("platform_charges")
    .update({ paid_on: paidOn, payment_method: method, payment_note: note })
    .eq("id", id)
    .is("paid_on", null)
    .is("voided_at", null)
    .select("tenant_id, period, amount_cents")
    .maybeSingle();
  if (error || !data) {
    if (error) console.error("[plataforma] pago:", error.message);
    return fail("No se pudo registrar. Actualiza la página y revisa si ya estaba pagado.");
  }
  await logPlatformEvent(service, {
    tenantId: data.tenant_id,
    actorId: session.userId,
    summary: `Registró el pago de ${prettyYearMonthLabel(String(data.period).slice(0, 7))}: ${formatCop(Number(data.amount_cents))}`,
  });
  refresh();
  return { error: null, saved: prev.saved + 1 };
}

/** Deshace un pago registrado por error: el cobro vuelve a quedar pendiente. */
export async function undoPlatformPaymentAction(chargeId: string): Promise<{ ok: boolean }> {
  const { session, service } = await requirePlatformOperator();
  if (!isUuid(chargeId)) return { ok: false };
  const { data, error } = await service
    .from("platform_charges")
    .update({ paid_on: null, payment_method: null, payment_note: null })
    .eq("id", chargeId)
    .not("paid_on", "is", null)
    .select("tenant_id, period")
    .maybeSingle();
  if (error || !data) return { ok: false };
  await logPlatformEvent(service, {
    tenantId: data.tenant_id,
    actorId: session.userId,
    summary: `Deshizo el pago de ${prettyYearMonthLabel(String(data.period).slice(0, 7))}`,
  });
  refresh();
  return { ok: true };
}

/** Anula el cobro de un mes, por ejemplo por cortesía. */
export async function voidPlatformChargeAction(
  chargeId: string,
  reason: string,
): Promise<{ ok: boolean }> {
  const { session, service } = await requirePlatformOperator();
  const why = reason.trim();
  if (!isUuid(chargeId) || !why) return { ok: false };
  const { data, error } = await service
    .from("platform_charges")
    .update({ voided_at: new Date().toISOString(), void_reason: why })
    .eq("id", chargeId)
    .is("paid_on", null)
    .is("voided_at", null)
    .select("tenant_id, period")
    .maybeSingle();
  if (error || !data) return { ok: false };
  await logPlatformEvent(service, {
    tenantId: data.tenant_id,
    actorId: session.userId,
    summary: `Anuló el cobro de ${prettyYearMonthLabel(String(data.period).slice(0, 7))}: ${why}`,
  });
  refresh();
  return { ok: true };
}

/** Anota que se abrió WhatsApp para recordar un cobro. */
export async function logWhatsappReminderAction(chargeId: string): Promise<void> {
  const { session, service } = await requirePlatformOperator();
  if (!isUuid(chargeId)) return;
  const { error } = await service.from("platform_reminders").insert({
    charge_id: chargeId,
    channel: "whatsapp",
    stage: "manual",
    sent_by: session.userId,
  });
  if (error) console.error("[plataforma] aviso:", error.message);
  refresh();
}
