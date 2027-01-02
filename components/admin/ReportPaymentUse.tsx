import type { ReportPaymentUse as PaymentUse } from "@/lib/admin-report-extras";
import { formatCop } from "@/lib/money";
import {
  panelMutedClass,
  panelSectionTitleClass,
  panelStrongClass,
} from "@/lib/panel-styles";

/** El color es del medio, no del puesto que ocupa. */
const COLORS: Record<PaymentUse["id"], { stroke: string; dot: string }> = {
  transfer: { stroke: "stroke-[#7a4fe0]", dot: "bg-[#7a4fe0]" },
  cash: { stroke: "stroke-[#b79cf6]", dot: "bg-[#b79cf6]" },
  card: {
    stroke: "stroke-[#3f2a7d] dark:stroke-[#f0ebff]",
    dot: "bg-[#3f2a7d] dark:bg-[#f0ebff]",
  },
  online: { stroke: "stroke-[#2a9a7c]", dot: "bg-[#2a9a7c]" },
  mixed: { stroke: "stroke-[#a8a4b3]", dot: "bg-[#a8a4b3]" },
};

const RADIUS = 52;
const LENGTH = 2 * Math.PI * RADIUS;
const GAP = 2.5;

function percentLabel(share: number): string {
  const pct = share * 100;
  return pct > 0 && pct < 1 ? "<1 %" : `${Math.round(pct)} %`;
}

/** Qué medios de pago se usaron más veces en el periodo. */
export function ReportPaymentUse({ payments }: { payments: PaymentUse[] }) {
  const total = payments.reduce((sum, p) => sum + p.count, 0);
  const slices = payments.map((p, i) => {
    const before = payments.slice(0, i).reduce((sum, prev) => sum + prev.count, 0);
    return { ...p, share: p.count / total, start: before / total };
  });

  return (
    <section className="min-w-0">
      <h2 className={panelSectionTitleClass}>Medios de pago más usados</h2>
      {total === 0 ? (
        <p className={`mt-2 text-body ${panelMutedClass}`}>Sin cobros en este periodo.</p>
      ) : (
        <div className="mt-5 flex items-center gap-6 sm:gap-10">
          <svg viewBox="0 0 128 128" className="size-32 shrink-0 -rotate-90 sm:size-40" aria-hidden>
            {slices.map((s) => {
              const length = s.share * LENGTH;
              const visible = slices.length > 1 ? Math.max(1, length - GAP) : length;
              return (
                <circle
                  key={s.id}
                  cx="64"
                  cy="64"
                  r={RADIUS}
                  fill="none"
                  strokeWidth="22"
                  strokeDasharray={`${visible} ${LENGTH - visible}`}
                  strokeDashoffset={-s.start * LENGTH}
                  className={COLORS[s.id].stroke}
                />
              );
            })}
          </svg>
          <ul className="flex min-w-0 flex-1 flex-col gap-x-10 gap-y-3 md:flex-row md:flex-wrap md:gap-y-5">
            {slices.map((s) => (
              <li key={s.id}>
                <p className={`flex items-center gap-2 text-body ${panelStrongClass}`}>
                  <span
                    className={`size-2.5 shrink-0 rounded-[3px] ${COLORS[s.id].dot}`}
                    aria-hidden
                  />
                  <span className="font-medium">{percentLabel(s.share)}</span>
                  <span className="min-w-0 truncate">{s.label}</span>
                </p>
                <p className={`pl-[18px] text-caption tabular-nums ${panelMutedClass}`}>
                  {s.count.toLocaleString("es-CO")} {s.count === 1 ? "pago" : "pagos"} ·{" "}
                  {formatCop(s.cents)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
