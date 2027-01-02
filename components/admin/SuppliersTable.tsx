import Link from "next/link";
import { ChevronRight, Truck } from "lucide-react";
import { ClickableTableRow } from "@/components/admin/ClickableTableRow";
import { IconTile } from "@/components/admin/IconTile";
import { formatCop } from "@/lib/money";
import {
  panelMutedClass,
  panelRowClass,
  panelStrongClass,
  panelThClass,
} from "@/lib/panel-styles";

export type SupplierTableRow = {
  id: string;
  name: string;
  /** NIT y teléfono, lo que haya. */
  contact: string;
  orderCount: number;
  pendingCents: number;
};

const tdClass = "py-3.5 pr-5 align-middle";

function ordersLabel(count: number): string {
  if (count === 0) return "Sin órdenes";
  return count === 1 ? "1 orden" : `${count} órdenes`;
}

export function SuppliersTable({ rows }: { rows: SupplierTableRow[] }) {
  const owes = (row: SupplierTableRow) =>
    row.pendingCents > 0 ? formatCop(row.pendingCents) : "Al día";
  const tile = (row: SupplierTableRow) => (
    <IconTile icon={Truck} tone={row.pendingCents > 0 ? "deep" : "soft"} />
  );
  const owesClass = (row: SupplierTableRow) =>
    row.pendingCents > 0 ? `font-medium ${panelStrongClass}` : panelMutedClass;

  return (
    <>
      <ul role="list" className="md:hidden">
        {rows.map((row) => (
          <li key={row.id} className={`first:border-t-0 ${panelRowClass}`}>
            <Link
              href={`/admin/proveedores/${row.id}`}
              prefetch={false}
              className="flex items-center gap-3 py-4"
            >
              {tile(row)}
              <span className="min-w-0 flex-1">
                <span className="flex items-start justify-between gap-3">
                  <span
                    className={`min-w-0 break-words text-body font-medium ${panelStrongClass}`}
                  >
                    {row.name}
                  </span>
                  <span
                    className={`shrink-0 text-body tabular-nums ${owesClass(row)}`}
                  >
                    {owes(row)}
                  </span>
                </span>
                <span
                  className={`mt-0.5 block text-caption ${panelMutedClass}`}
                >
                  {[row.contact, ordersLabel(row.orderCount)]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <table className="hidden w-full text-left md:table">
        <thead>
          <tr>
            <th scope="col" className={`${panelThClass} w-[46%]`}>
              Proveedor
            </th>
            <th scope="col" className={`${panelThClass} w-[22%]`}>
              Órdenes
            </th>
            <th scope="col" className={`${panelThClass} text-right`}>
              Le debes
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
              href={`/admin/proveedores/${row.id}`}
              ariaLabel={`Ver proveedor ${row.name}`}
              className={panelRowClass}
            >
              <td className={tdClass}>
                <span className="flex items-center gap-3.5">
                  {tile(row)}
                  <span className="min-w-0">
                    <span
                      className={`line-clamp-2 break-words text-body font-medium ${panelStrongClass}`}
                    >
                      {row.name}
                    </span>
                    <span
                      className={`mt-0.5 block text-caption ${panelMutedClass}`}
                    >
                      {row.contact || "Sin datos de contacto"}
                    </span>
                  </span>
                </span>
              </td>
              <td
                className={`${tdClass} text-body ${row.orderCount > 0 ? panelStrongClass : panelMutedClass}`}
              >
                {ordersLabel(row.orderCount)}
              </td>
              <td
                className={`${tdClass} whitespace-nowrap text-right tabular-nums ${
                  row.pendingCents > 0 ? "text-heading" : "text-body"
                } ${owesClass(row)}`}
              >
                {owes(row)}
              </td>
              <td className="py-3.5 align-middle">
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
