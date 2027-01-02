import { addCalendarDaysReport, todayYmdInReportStore } from "@/lib/admin-report-range";
import { adminSupportWhatsAppUrl } from "@/lib/brand";
import { sendHtmlEmail } from "@/lib/email/send";
import { formatCop } from "@/lib/money";
import {
  CHARGE_LEAD_DAYS,
  monthTitle,
  reminderStageFor,
  reminderText,
} from "@/lib/platform-billing";
import {
  ensurePlatformCharges,
  fetchPlatformAccounts,
  fetchPlatformCharges,
} from "@/lib/platform-data";
import type { PlatformService } from "@/lib/platform-operator-actions";

/** Remitente de los avisos de pago, con dominio verificado en Resend. */
export function billingEmailFrom(): string | null {
  return process.env.BILLING_EMAIL_FROM?.trim() || null;
}

/** El correo automático necesita llave, remitente y la clave de la tarea diaria. */
export function billingEmailReady(): boolean {
  return Boolean(
    billingEmailFrom() &&
      process.env.RESEND_API_KEY?.trim() &&
      process.env.CRON_SECRET?.trim(),
  );
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function reminderHtml(text: string, title: string, amount: string): string {
  return `<!doctype html><html lang="es"><body style="margin:0;background:#f5f3fa;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#18181b">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:8px">
<tr><td style="padding:28px 28px 0;font-size:20px;font-weight:700"><span style="color:#7a4fe0">&lt;</span>berea<span style="color:#7a4fe0">&gt;</span></td></tr>
<tr><td style="padding:20px 28px 0;font-size:15px;color:#71717a">${escapeHtml(title)}</td></tr>
<tr><td style="padding:2px 28px 0;font-size:28px;font-weight:700">${escapeHtml(amount)}</td></tr>
<tr><td style="padding:16px 28px 0;font-size:16px;line-height:1.5">${escapeHtml(text)}</td></tr>
<tr><td style="padding:24px 28px 28px"><a href="${escapeHtml(adminSupportWhatsAppUrl)}" style="display:inline-block;background:#7a4fe0;color:#ffffff;text-decoration:none;font-size:16px;font-weight:700;padding:12px 20px;border-radius:8px">Enviar comprobante</a></td></tr>
</table></td></tr></table></body></html>`;
}

/**
 * Tarea diaria: crea los cobros que toca y envía los avisos por correo. Cada aviso se
 * anota antes de enviarlo, así no sale dos veces si la tarea se repite.
 */
export async function runDailyBilling(
  service: PlatformService,
  today: string = todayYmdInReportStore(),
): Promise<{ sent: number; failed: number; skipped: string | null }> {
  await ensurePlatformCharges(service, today);
  const from = billingEmailFrom();
  if (!from) return { sent: 0, failed: 0, skipped: "Falta BILLING_EMAIL_FROM" };

  const [accounts, charges] = await Promise.all([
    fetchPlatformAccounts(service),
    fetchPlatformCharges(service, today),
  ]);
  const byTenant = new Map(accounts.map((account) => [account.id, account]));
  const horizon = addCalendarDaysReport(today, CHARGE_LEAD_DAYS);
  let sent = 0;
  let failed = 0;

  for (const charge of charges) {
    if (charge.status !== "pending" && charge.status !== "overdue") continue;
    if (charge.dueDate > horizon) continue;
    const account = byTenant.get(charge.tenantId);
    if (!account?.plan?.autoReminders || account.plan.paused || !account.contact.email) continue;
    const stage = reminderStageFor(charge.dueDate, today);
    if (!stage) continue;

    const { data: claim, error: claimError } = await service
      .from("platform_reminders")
      .insert({ charge_id: charge.id, channel: "email", stage })
      .select("id")
      .maybeSingle();
    // 23505: ese aviso ya se envió.
    if (claimError || !claim) {
      if (claimError && claimError.code !== "23505") {
        console.error("[cobros] aviso:", claimError.message);
        failed += 1;
      }
      continue;
    }

    const title = `Mensualidad de ${account.tradeName} · ${monthTitle(charge.month)}`;
    const text = reminderText(account.contact, charge, today).replace(/ por aquí\.$/, " por WhatsApp.");
    const result = await sendHtmlEmail({
      to: account.contact.email,
      from,
      subject: stage === "overdue" ? `Pago vencido: ${title}` : title,
      html: reminderHtml(text, title, formatCop(charge.amountCents)),
      text,
      idempotencyKey: `cobro-${charge.id}-${stage}`,
    });
    if (result.ok) {
      sent += 1;
    } else {
      failed += 1;
      // No salió: se libera para intentarlo mañana.
      await service.from("platform_reminders").delete().eq("id", claim.id);
    }
  }
  return { sent, failed, skipped: null };
}
