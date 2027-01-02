import Link from "next/link";
import { ChevronRight, Package } from "lucide-react";
import { ClickableTableRow } from "@/components/admin/ClickableTableRow";
import { CreditProgress } from "@/components/admin/CreditStatus";
import { IconTile } from "@/components/admin/IconTile";
import { SupplierReceiptStatus } from "@/components/admin/SupplierReceiptStatus";
import { formatCop } from "@/lib/money";
import {
  panelMutedClass,
  panelRowClass,
  panelStrongClass,
  panelThClass,
} from "@/lib/panel-styles";

export type SupplierOrderRow = {
  id: string;
  folio: string;
  /** «3 de diciembre». */
  day: string;
  totalCents: number;
  paidCents: number;
  pendingCents: number;
  receiptStatus: string;
  cancelled: boolean;
};

const tdClass = "py-3.5 pr-5 align-middle";

export function SupplierOrdersTable({
  supplierId,
  rows,
}: {
  supplierId: string;
  rows: SupplierOrderRow[];
}) {
  const href = (row: SupplierOrderRow) =>
    `/admin/proveedores/${supplierId}/facturas/${row.id}`;
  const pending = (row: SupplierOrderRow) =>
    row.cancelled
      ? "—"
      : row.pendingCents > 0
        ? formatCop(row.pendingCents)
        : "Pagada";
  const tile = (row: SupplierOrderRow) => (
    <IconTile
      icon={Package}
      tone={row.cancelled ? "muted" : row.pendingCents > 0 ? "deep" : "soft"}
    />
  );
  const pendingClass = (row: SupplierOrderRow) =>
    !row.cancelled && row.pendingCents > 0
      ? `font-medium ${panelStrongClass}`
      : panelMutedClass;

  return (
    <>
      <ul role="list" className="md:hidden">
        {rows.map((row) => (
          <li key={row.id} className={`first:border-t-0 ${panelRowClass}`}>
            <Link
              href={href(row)}
              prefetch={false}
              className="flex items-start gap-3 py-4"
            >
              {tile(row)}
              <span className="min-w-0 flex-1">
                <span className="flex items-start justify-between gap-3">
                  <span className={`text-body font-medium ${panelStrongClass}`}>
                    {row.day}
                  </span>
                  <span
                    className={`shrink-0 text-body tabular-nums ${pendingClass(row)}`}
                  >
                    {pending(row)}
                  </span>
                </span>
                <span
                  className={`mt-0.5 block text-caption ${panelMutedClass}`}
                >
                  {row.folio}
                </span>
                <span className="mt-2.5 block">
                  <CreditProgress
                    paidCents={row.paidCents}
                    totalCents={row.totalCents}
                  />
                </span>
                <span
                  className={`mt-1.5 flex flex-wrap justify-between gap-x-3 text-caption ${panelMutedClass}`}
                >
                  <span className="tabular-nums">
                    Abonaste {formatCop(row.paidCents)} de{" "}
                    {formatCop(row.totalCents)}
                  </span>
                  <span className={panelStrongClass}>
                    <SupplierReceiptStatus
                      status={row.receiptStatus}
                      cancelled={row.cancelled}
                    />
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
            <th scope="col" className={`${panelThClass} w-[34%]`}>
              Orden
            </th>
            <th scope="col" className={panelThClass}>
              Mercancía
            </th>
            <th scope="col" className={`${panelThClass} w-[23%]`}>
              Abonado
            </th>
            <th scope="col" className={`${panelThClass} text-right`}>
              Debes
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
              href={href(row)}
              ariaLabel={`Ver orden ${row.folio}`}
              className={panelRowClass}
            >
              <td className={tdClass}>
                <span className="flex items-center gap-3.5">
                  <span className="hidden xl:block">{tile(row)}</span>
                  <span>
                    <span
                      className={`block whitespace-nowrap text-body font-medium ${panelStrongClass}`}
                    >
                      {row.day}
                    </span>
                    <span
                      className={`mt-0.5 block whitespace-nowrap text-caption ${panelMutedClass}`}
                    >
                      {row.folio}
                    </span>
                  </span>
                </span>
              </td>
              <td className={`${tdClass} text-body ${panelStrongClass}`}>
                <SupplierReceiptStatus
                  status={row.receiptStatus}
                  cancelled={row.cancelled}
                />
              </td>
              <td className={tdClass}>
                <span
                  className={`block text-body tabular-nums ${panelStrongClass}`}
                >
                  {formatCop(row.paidCents)}{" "}
                  <span
                    className={`whitespace-nowrap text-caption ${panelMutedClass}`}
                  >
                    de {formatCop(row.totalCents)}
                  </span>
                </span>
                <span className="mt-2 block">
                  <CreditProgress
                    paidCents={row.paidCents}
                    totalCents={row.totalCents}
                  />
                </span>
              </td>
              <td
                className={`${tdClass} whitespace-nowrap text-right text-body tabular-nums ${pendingClass(row)}`}
              >
                {pending(row)}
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
