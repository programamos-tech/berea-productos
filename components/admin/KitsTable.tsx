import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ClickableTableRow } from "@/components/admin/ClickableTableRow";
import { KitStatus } from "@/components/admin/KitStatus";
import { KitThumb } from "@/components/admin/KitThumb";
import { StaticCopCents, StaticInteger } from "@/components/admin/ReportsAnimatedFigures";
import {
  panelMutedClass,
  panelRowClass,
  panelStrongClass,
  panelThClass,
} from "@/lib/panel-styles";

export type KitsTableRow = {
  id: string;
  name: string;
  imageUrl: string | null;
  itemsCount: number;
  priceCents: number;
  buildable: number;
  published: boolean;
};

const tdClass = "py-3 pr-5 align-middle";

export function KitsTable({ rows }: { rows: KitsTableRow[] }) {
  const nameClass = `line-clamp-2 break-words text-body font-medium ${panelStrongClass}`;
  const secondLine = (row: KitsTableRow) => (
    <span className={`mt-0.5 block text-caption ${panelMutedClass}`}>
      {row.itemsCount === 1 ? "1 producto" : `${row.itemsCount} productos`}
    </span>
  );

  return (
    <>
      <ul role="list" className="md:hidden">
        {rows.map((row) => (
          <li key={row.id} className={`first:border-t-0 ${panelRowClass}`}>
            <Link
              href={`/admin/kits/${row.id}`}
              prefetch={false}
              className="flex items-start gap-3.5 py-4"
            >
              <KitThumb imageUrl={row.imageUrl} />
              <span className="min-w-0 flex-1">
                <span className="flex items-start justify-between gap-3">
                  <span className={nameClass}>{row.name}</span>
                  <span
                    className={`shrink-0 text-body font-medium tabular-nums ${panelStrongClass}`}
                  >
                    <StaticCopCents cents={row.priceCents} />
                  </span>
                </span>
                {secondLine(row)}
                <span
                  className={`mt-1.5 flex flex-wrap items-baseline gap-x-3 text-body ${panelStrongClass}`}
                >
                  <KitStatus published={row.published} buildable={row.buildable} />
                  <span className={panelMutedClass}>
                    Se pueden armar <StaticInteger value={row.buildable} />
                  </span>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <table className="hidden w-full text-left md:table">
        <thead>
          <tr>
            <th scope="col" className={`${panelThClass} w-[42%]`}>
              Kit
            </th>
            <th scope="col" className={`${panelThClass} text-right`}>
              Se pueden armar
            </th>
            <th scope="col" className={panelThClass}>
              Estado
            </th>
            <th scope="col" className={`${panelThClass} text-right`}>
              Precio
            </th>
            <th scope="col" className={panelThClass}>
              <span className="sr-only">Abrir</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <ClickableTableRow
              key={row.id}
              href={`/admin/kits/${row.id}`}
              ariaLabel={`Ver kit ${row.name}`}
              className={panelRowClass}
            >
              <td className={tdClass}>
                <span className="flex items-center gap-3.5">
                  <KitThumb imageUrl={row.imageUrl} />
                  <span className="min-w-0">
                    <span className={nameClass}>{row.name}</span>
                    {secondLine(row)}
                  </span>
                </span>
              </td>
              <td
                className={`${tdClass} text-right text-heading font-medium tabular-nums ${panelStrongClass}`}
              >
                <StaticInteger value={row.buildable} />
              </td>
              <td className={`${tdClass} text-body ${panelStrongClass}`}>
                <KitStatus published={row.published} buildable={row.buildable} />
              </td>
              <td
                className={`${tdClass} whitespace-nowrap text-right text-body font-medium tabular-nums ${panelStrongClass}`}
              >
                <StaticCopCents cents={row.priceCents} />
              </td>
              <td className="py-3 align-middle">
                <ChevronRight
                  className="ml-auto size-4 text-zinc-400"
                  strokeWidth={1.75}
                  aria-hidden
                />
              </td>
            </ClickableTableRow>
          ))}
        </tbody>
      </table>
    </>
  );
}
