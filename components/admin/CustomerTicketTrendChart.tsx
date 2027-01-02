import { formatCop } from "@/lib/money";
import type { TicketTrendPoint } from "@/lib/customer-ticket-trend";

const MAX_BARS = 10;
const MAX_BARS_MOBILE = 6;

const inThousands = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 });

/** Ticket promedio de los últimos días con compra; el más reciente va resaltado. */
export function CustomerTicketTrendChart({
  points,
}: {
  points: TicketTrendPoint[];
}) {
  const bars = points.slice(-MAX_BARS);
  if (bars.length === 0) return null;
  const max = Math.max(...bars.map((b) => b.avgCents), 1);

  return (
    <figure>
      <ol className="flex items-end gap-2 sm:gap-4">
        {bars.map((b, i) => {
          const last = i === bars.length - 1;
          const label = b.detail ?? `${b.labelX ?? b.monthKey}: ${formatCop(b.avgCents)}`;
          return (
            <li
              key={b.monthKey}
              title={label}
              aria-label={label}
              className={`min-w-0 max-w-16 flex-1 flex-col items-center ${
                i < bars.length - MAX_BARS_MOBILE ? "hidden sm:flex" : "flex"
              } ${
                last
                  ? "text-zinc-900 dark:text-zinc-100"
                  : "text-zinc-500 dark:text-zinc-400"
              }`}
            >
              <span className="text-[13px]">{inThousands.format(b.avgCents / 1000)}</span>
              <span className="mt-2 flex h-36 w-full items-end justify-center">
                <span
                  className={`w-full max-w-9 rounded-[5px] ${
                    last
                      ? "bg-[var(--admin-coral)]"
                      : "bg-[#e5defc] dark:bg-[#3b3157]"
                  }`}
                  style={{ height: `${Math.max(2, (b.avgCents / max) * 100)}%` }}
                />
              </span>
              <span className="mt-2 whitespace-nowrap text-[13px]">
                {b.labelX ?? b.monthKey}
              </span>
            </li>
          );
        })}
      </ol>
      <figcaption className="mt-4 text-[13px] text-zinc-500 dark:text-zinc-400">
        Miles de pesos, en los últimos días con compra
      </figcaption>
    </figure>
  );
}
