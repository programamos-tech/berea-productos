import { adminSupportWhatsAppUrl } from "@/lib/brand";
import { prettyReportDayLabel, todayYmdInReportStore } from "@/lib/admin-report-range";
import { formatCop } from "@/lib/money";
import { panelLinkClass } from "@/lib/panel-styles";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Aviso de la mensualidad de Berea en el panel del cliente. La base decide si se
 * muestra: solo al propietario y solo desde 5 días antes del vencimiento.
 */
export async function AccountPaymentNotice() {
  const today = todayYmdInReportStore();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("account_payment_notice", { p_today: today });
  if (error) {
    console.error("[panel] aviso de pago:", error.message);
    return null;
  }
  const notice = (data as { amount_cents: number; due_date: string }[] | null)?.[0];
  if (!notice) return null;

  const overdue = notice.due_date < today;
  const when =
    notice.due_date === today
      ? "vence hoy"
      : `${overdue ? "venció" : "vence"} el ${prettyReportDayLabel(notice.due_date)}`;
  return (
    <p
      role="status"
      className={`mb-5 rounded-lg px-4 py-3 text-body text-zinc-900 print:hidden dark:text-zinc-100 ${
        overdue
          ? "bg-[#fbeeee] dark:bg-[#b3434a]/20"
          : "bg-[var(--admin-coral-mist)] dark:bg-zinc-900"
      }`}
    >
      Tu mensualidad de Berea, por {formatCop(Number(notice.amount_cents))}, {when}.{" "}
      <a
        href={`${adminSupportWhatsAppUrl}?text=${encodeURIComponent("Hola, les envío el comprobante de la mensualidad.")}`}
        target="_blank"
        rel="noopener noreferrer"
        className={`font-medium ${panelLinkClass}`}
      >
        Enviar comprobante
      </a>
    </p>
  );
}
