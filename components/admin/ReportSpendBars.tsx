import type { ReportSpend, ReportSpendGroup } from "@/lib/admin-report-extras";
import { formatCop } from "@/lib/money";
import {
  panelMutedClass,
  panelSectionTitleClass,
  panelStrongClass,
} from "@/lib/panel-styles";

/** Conceptos a la vista; el resto se junta para no alargar la lista. */
const MAX_ROWS = 5;

function visibleRows(group: ReportSpendGroup) {
  if (group.rows.length <= MAX_ROWS + 1) return group.rows;
  const rest = group.rows.slice(MAX_ROWS);
  return [
    ...group.rows.slice(0, MAX_ROWS),
    {
      concept: `Otros ${rest.length} conceptos`,
      cents: rest.reduce((sum, row) => sum + row.cents, 0),
    },
  ];
}

/** En qué se fueron los gastos y los egresos. Las dos listas usan la misma escala. */
export function ReportSpendBars({ spend }: { spend: ReportSpend }) {
  const groups = [
    { title: "Gastos", group: spend.gastos, bar: "bg-[var(--admin-coral)]" },
    { title: "Egresos", group: spend.egresos, bar: "bg-[#b79cf6] dark:bg-[#cfc2f8]" },
  ]
    .filter(({ group }) => group.totalCents > 0)
    .map((g) => ({ ...g, rows: visibleRows(g.group) }));
  const max = Math.max(1, ...groups.flatMap((g) => g.rows.map((row) => row.cents)));

  return (
    <section className="min-w-0">
      <h2 className={panelSectionTitleClass}>En qué se fue la plata</h2>
      {groups.length === 0 ? (
        <p className={`mt-2 text-body ${panelMutedClass}`}>
          Sin gastos ni egresos en este periodo.
        </p>
      ) : (
        <div className="mt-5 grid items-start gap-x-14 gap-y-8 md:grid-cols-2">
          {groups.map(({ title, group, bar, rows }) => (
            <div key={title}>
              <h3 className="flex items-baseline justify-between gap-4 text-body">
                <span className={panelMutedClass}>{title}</span>
                <span className={`font-medium tabular-nums ${panelStrongClass}`}>
                  {formatCop(group.totalCents)}
                </span>
              </h3>
              <ul className="mt-3 space-y-3">
                {rows.map((row) => (
                  <li key={row.concept}>
                    <p className="flex items-baseline justify-between gap-4 text-body">
                      <span className={`min-w-0 truncate ${panelStrongClass}`} title={row.concept}>
                        {row.concept}
                      </span>
                      <span className={`shrink-0 tabular-nums ${panelMutedClass}`}>
                        {formatCop(row.cents)}
                      </span>
                    </p>
                    <span
                      aria-hidden
                      className={`mt-1.5 block h-2 min-w-[3px] rounded-r-[4px] ${bar}`}
                      style={{ width: `${(row.cents / max) * 100}%` }}
                    />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
