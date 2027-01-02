import { StatusDot, type StatusDotTone } from "@/components/admin/StatusDot";
import Link from "next/link";
import { Eye } from "lucide-react";
import { StaticCopCents } from "@/components/admin/ReportsAnimatedFigures";
import type { CreditListRow } from "@/lib/admin-order-credits";
import {
  orderCreditUiStatusBadge,
} from "@/lib/order-credit";
import { formatVentaFecha, ventaNumeroReferencia } from "@/lib/ventas-sales";

const thClass =
  "pb-3 pr-4 text-left text-zinc-500 text-sm font-normal";

function creditTone(status: CreditListRow["uiStatus"]): StatusDotTone {
  if (status === "paid") return "green";
  return status === "cancelled" ? "red" : "amber";
}

function CreditMobileBody({
  row,
}: {
  row: CreditListRow;
}) {
  const ref = ventaNumeroReferencia(row.id);
  const badge = orderCreditUiStatusBadge(row.uiStatus);
  return (
    <>
      <div className="min-w-0">
        <p className="text-sm font-medium tabular-nums text-zinc-900 dark:text-zinc-100">
          {ref}
        </p>
        <p className="mt-0.5 truncate text-sm text-zinc-800 dark:text-zinc-200">
          {row.customerName}
        </p>
        <p className="mt-1 text-sm text-zinc-500">{formatVentaFecha(row.createdAt)}</p>
        <p className="mt-1.5 text-xs">
          <StatusDot tone={creditTone(row.uiStatus)}>{badge.label}</StatusDot>
          <span className="mx-1.5 text-zinc-500">·</span>
          <span className={`tabular-nums text-zinc-900 dark:text-zinc-100`}>
            Pendiente <StaticCopCents cents={row.pendingCents} />
          </span>
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-2">
        <p className="text-sm font-medium tabular-nums text-zinc-900 dark:text-zinc-50">
          <StaticCopCents cents={row.totalCents} />
        </p>
        <span
          className="inline-flex size-8 items-center justify-center rounded-lg text-zinc-500 dark:text-zinc-400"
          aria-hidden
        >
          <Eye className="size-4" strokeWidth={2} />
        </span>
      </div>
    </>
  );
}

export function CreditosTable({
  rows,
  preview = false,
}: {
  rows: CreditListRow[];
  /** Lista de muestra: se ve igual, sin abrir la factura. */
  preview?: boolean;
}) {
  if (rows.length === 0) {
    return (
      <p className="py-8 text-sm text-zinc-500 dark:text-zinc-400">
        No hay créditos que coincidan con los filtros.
      </p>
    );
  }

  return (
    <>
      <ul
        role="list"
        className="divide-y divide-zinc-100 xl:hidden dark:divide-zinc-800"
      >
        {rows.map((row) => {
          const ref = ventaNumeroReferencia(row.id);
          const body = <CreditMobileBody row={row} />;
          return (
            <li key={row.id} className="min-w-0">
              {preview ? (
                <Link
                  href={`/admin/modulos/creditos/${row.id}`}
                  prefetch={false}
                  className="flex items-start justify-between gap-3 py-3 no-underline transition hover:bg-zinc-50/60 dark:hover:bg-zinc-900/40"
                  aria-label={`Ver crédito ${ref}, ${row.customerName}`}
                >
                  {body}
                </Link>
              ) : (
                <Link
                  href={`/admin/creditos/${row.id}`}
                  prefetch={false}
                  className="flex items-start justify-between gap-3 py-3 no-underline transition hover:bg-zinc-50/60 dark:hover:bg-zinc-900/40"
                  aria-label={`Ver crédito ${ref}, ${row.customerName}`}
                >
                  {body}
                </Link>
              )}
            </li>
          );
        })}
      </ul>

      <div className="hidden min-w-0 overflow-x-auto xl:block">
        <table className="min-w-full text-left text-sm">
          <thead>
            <tr>
              <th className={thClass}>Factura</th>
              <th className={thClass}>Cliente</th>
              <th className={thClass}>Fecha</th>
              <th className={`${thClass} text-right`}>Total</th>
              <th className={`${thClass} text-right`}>Pagado</th>
              <th className={`${thClass} text-right`}>Pendiente</th>
              <th className={thClass}>Estado</th>
              <th className={`${thClass} pr-0 text-right`}> </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const ref = ventaNumeroReferencia(row.id);
              const badge = orderCreditUiStatusBadge(row.uiStatus);
              return (
                <tr
                  key={row.id}
                  className="border-t border-zinc-100 dark:border-zinc-800"
                >
                  <td className="py-2.5 pr-4 text-sm font-medium tabular-nums text-zinc-900 dark:text-zinc-100">
                    {ref}
                  </td>
                  <td className="py-2.5 pr-4 text-zinc-800 dark:text-zinc-200">
                    {row.customerName}
                  </td>
                  <td className="whitespace-nowrap py-2.5 pr-4 text-zinc-600 dark:text-zinc-300">
                    {formatVentaFecha(row.createdAt)}
                  </td>
                  <td className="py-2.5 pr-4 text-right tabular-nums text-zinc-900 dark:text-zinc-100">
                    <StaticCopCents cents={row.totalCents} />
                  </td>
                  <td className="py-2.5 pr-4 text-right tabular-nums text-zinc-600 dark:text-zinc-300">
                    <StaticCopCents cents={row.paidCents} />
                  </td>
                  <td
                    className={`py-2.5 pr-4 text-right text-zinc-900 dark:text-zinc-100`}
                  >
                    <StaticCopCents cents={row.pendingCents} />
                  </td>
                  <td className="py-2.5 pr-4">
                    <StatusDot tone={creditTone(row.uiStatus)}>{badge.label}</StatusDot>
                  </td>
                  <td className="py-2.5 pr-0 text-right">
                    {preview ? (
                      <Link
                        href={`/admin/modulos/creditos/${row.id}`}
                        prefetch={false}
                        className="inline-flex size-8 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-50 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                        aria-label={`Ver crédito ${ref}`}
                      >
                        <Eye className="size-4" strokeWidth={2} />
                      </Link>
                    ) : (
                      <Link
                        href={`/admin/creditos/${row.id}`}
                        prefetch={false}
                        className="inline-flex size-8 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-50 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                        aria-label={`Ver crédito ${ref}`}
                      >
                        <Eye className="size-4" strokeWidth={2} />
                      </Link>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
