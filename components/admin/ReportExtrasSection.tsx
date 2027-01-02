import { ReportHoursHeatmap } from "@/components/admin/ReportHoursHeatmap";
import { ReportPaymentUse } from "@/components/admin/ReportPaymentUse";
import { ReportSpendBars } from "@/components/admin/ReportSpendBars";
import {
  fetchAdminReportExtras,
  type AdminReportExtras,
} from "@/lib/admin-report-extras";
import { loadAdminPermissions } from "@/lib/load-admin-permissions";
import { panelErrorTextClass } from "@/lib/panel-styles";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const blockClass =
  "animate-pulse rounded-lg bg-zinc-100 motion-reduce:animate-none dark:bg-zinc-900";

export function ReportExtrasSkeleton() {
  return (
    <div role="status" className="space-y-10">
      <span className="sr-only">Cargando gráficas…</span>
      <div className={`h-72 ${blockClass}`} />
      <div className="grid gap-10 md:grid-cols-2">
        <div className={`h-56 ${blockClass}`} />
        <div className={`h-56 ${blockClass}`} />
      </div>
    </div>
  );
}

export function ReportExtras({ hours, payments, spend }: AdminReportExtras) {
  return (
    <div className="space-y-10">
      <ReportHoursHeatmap rows={hours} />
      {spend ? (
        <div className="border-t border-zinc-200 pt-8 dark:border-zinc-800">
          <ReportSpendBars spend={spend} />
        </div>
      ) : null}
      <div className="border-t border-zinc-200 pt-8 dark:border-zinc-800">
        <ReportPaymentUse payments={payments} />
      </div>
    </div>
  );
}

/** Gráficas que acompañan al reporte; siguen el mes o el periodo elegido. */
export async function ReportExtrasSection({ from, to }: { from: string; to: string }) {
  let extras: AdminReportExtras;
  try {
    const [supabase, perm] = await Promise.all([
      createSupabaseServerClient(),
      loadAdminPermissions(),
    ]);
    extras = await fetchAdminReportExtras(supabase, {
      from,
      to,
      includeSpend: Boolean(perm?.permissions.egresos_ver),
    });
  } catch (err) {
    console.error("[admin reportes] extras:", err);
    return (
      <p role="alert" className={`text-body ${panelErrorTextClass}`}>
        No se pudieron cargar las horas fuertes, los gastos y los medios de pago.
        Actualiza la página.
      </p>
    );
  }
  return <ReportExtras key={`${from}-${to}`} {...extras} />;
}
