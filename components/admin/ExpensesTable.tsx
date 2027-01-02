"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ClickableTableRow } from "@/components/admin/ClickableTableRow";
import { ExpenseCancelButton } from "@/components/admin/ExpenseCancelButton";
import {
  ExpenseConceptIcon,
  expenseKindTextClass,
} from "@/components/admin/ExpenseConceptIcon";
import { StaticCopCents } from "@/components/admin/ReportsAnimatedFigures";
import { StatusDot } from "@/components/admin/StatusDot";
import {
  prettyReportDayLabel,
  reportCalendarDayKeyFromIso,
} from "@/lib/admin-report-range";
import {
  expenseKindLabel,
  expensePaymentMethodLabel,
  expenseScopeLabel,
  type ExpenseKind,
  type ExpenseScope,
} from "@/lib/expenses-constants";
import {
  panelLinkClass,
  panelMutedClass,
  panelRowClass,
  panelStrongClass,
  panelThClass,
} from "@/lib/panel-styles";
import { formatStoreDateTime } from "@/lib/store-datetime-format";
import { ventaNumeroReferencia } from "@/lib/ventas-sales";

export type ExpenseTableRow = {
  id: string;
  concept: string;
  amount_cents: number;
  payment_method: string | null;
  notes: string | null;
  expense_date: string | null;
  created_at: string | null;
  is_cancelled: boolean;
  expense_kind: ExpenseKind;
  expense_scope: ExpenseScope;
  supplierLink: {
    supplierId: string;
    invoiceId: string;
    folio: string | null;
  } | null;
};

const tdClass = "py-4 pr-5 align-top";
const secondLineClass = `mt-0.5 block text-caption ${panelMutedClass}`;

/** Día completo y, aparte, la hora (con el año si no es el actual). */
function expenseWhen(
  row: ExpenseTableRow,
  today: string,
): { day: string; detail: string } {
  const ymd = row.created_at
    ? reportCalendarDayKeyFromIso(row.created_at)
    : (row.expense_date ?? "").trim().slice(0, 10);
  if (!ymd) return { day: "—", detail: "" };
  const year = ymd.slice(0, 4);
  const time = row.created_at
    ? formatStoreDateTime(row.created_at, {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      })
    : "";
  return {
    day: prettyReportDayLabel(ymd),
    detail: [year === today.slice(0, 4) ? "" : year, time]
      .filter(Boolean)
      .join(" · "),
  };
}

export function ExpensesTable({
  rows,
  canCancel,
  today,
  emptyMessage = "No hay registros que coincidan con los filtros.",
}: {
  rows: ExpenseTableRow[];
  canCancel: boolean;
  /** Día de hoy en la hora de la tienda (AAAA-MM-DD). */
  today: string;
  emptyMessage?: string;
}) {
  if (rows.length === 0) {
    return (
      <p className={`py-16 text-center text-body ${panelMutedClass}`}>
        {emptyMessage}
      </p>
    );
  }

  const items = rows.map((row) => ({
    row,
    href: `/admin/egresos/${row.id}`,
    number: ventaNumeroReferencia(row.id),
    concept: row.concept || "Gasto",
    note: row.notes?.trim() ?? "",
    payment: expensePaymentMethodLabel(row.payment_method),
    scope: expenseScopeLabel(row.expense_scope),
    kind: expenseKindLabel(row.expense_kind),
    when: expenseWhen(row, today),
    amount: (
      <span
        className={
          row.is_cancelled
            ? `line-through ${panelMutedClass}`
            : `font-medium ${panelStrongClass}`
        }
      >
        <StaticCopCents cents={row.amount_cents} />
      </span>
    ),
  }));

  return (
    <>
      <ul role="list" className="md:hidden">
        {items.map((e) => (
          <li key={e.row.id} className={`${panelRowClass} first:border-t-0`}>
            <Link
              href={e.href}
              prefetch={false}
              className="flex items-center gap-3 py-4"
              aria-label={`Ver gasto ${e.number}, ${e.concept}`}
            >
              <ExpenseConceptIcon
                concept={e.concept}
                kind={e.row.expense_kind}
                muted={e.row.is_cancelled}
              />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-3">
                  <span
                    className={`min-w-0 truncate text-body font-medium ${panelStrongClass}`}
                  >
                    {e.concept}
                  </span>
                  <span className="shrink-0 text-body">{e.amount}</span>
                </span>
                <span
                  className={`mt-1 flex items-baseline justify-between gap-3 text-caption ${panelMutedClass}`}
                >
                  <span className="min-w-0 truncate">
                    {e.when.day} · {e.payment}
                  </span>
                  <span className="shrink-0">
                    {e.row.is_cancelled ? (
                      <StatusDot tone="red">Anulado</StatusDot>
                    ) : (
                      <span className={expenseKindTextClass[e.row.expense_kind]}>
                        {e.kind}
                      </span>
                    )}
                  </span>
                </span>
                {e.note ? (
                  <span
                    className={`mt-1 block truncate text-caption ${panelMutedClass}`}
                  >
                    {e.note}
                  </span>
                ) : null}
              </span>
              <ChevronRight
                className={`size-4 shrink-0 ${panelMutedClass}`}
                strokeWidth={1.75}
                aria-hidden
              />
            </Link>
          </li>
        ))}
      </ul>

      <div className="hidden min-w-0 overflow-x-auto md:block">
        <table className="w-full min-w-[680px] text-left text-body">
          <thead>
            <tr>
              <th className={panelThClass}>Concepto</th>
              <th className={panelThClass}>Fecha</th>
              <th className={panelThClass}>Pago</th>
              <th className={panelThClass}>Tipo</th>
              <th
                className={`${panelThClass} text-right ${canCancel ? "!pr-5" : "!pr-0"}`}
              >
                Monto
              </th>
              {canCancel ? (
                <th className={`${panelThClass} !pr-0`}>
                  <span className="sr-only">Anular</span>
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {items.map((e) => (
              <ClickableTableRow
                key={e.row.id}
                href={e.href}
                ariaLabel={`Ver gasto ${e.number}, ${e.concept}`}
                className={panelRowClass}
              >
                <td className={`w-[42%] max-w-0 ${tdClass}`}>
                  <div className="flex items-start gap-3.5">
                    <ExpenseConceptIcon
                      concept={e.concept}
                      kind={e.row.expense_kind}
                      muted={e.row.is_cancelled}
                    />
                    <div className="min-w-0 flex-1">
                      <span
                        className={`block truncate font-medium ${panelStrongClass}`}
                        title={e.concept}
                      >
                        {e.concept}
                      </span>
                      <span
                        className={`${secondLineClass} truncate`}
                        title={e.note || undefined}
                      >
                        {e.number}
                        {e.note ? ` · ${e.note}` : ""}
                      </span>
                      {e.row.supplierLink ? (
                        <Link
                          href={`/admin/proveedores/${e.row.supplierLink.supplierId}/facturas/${e.row.supplierLink.invoiceId}`}
                          onClick={(ev) => ev.stopPropagation()}
                          onKeyDown={(ev) => ev.stopPropagation()}
                          className={`mt-0.5 block truncate text-caption ${panelLinkClass}`}
                        >
                          Proveedor
                          {e.row.supplierLink.folio
                            ? ` · ${e.row.supplierLink.folio}`
                            : ""}
                        </Link>
                      ) : null}
                    </div>
                  </div>
                </td>
                <td className={`whitespace-nowrap ${tdClass}`}>
                  <span className={`block ${panelStrongClass}`}>{e.when.day}</span>
                  <span className={secondLineClass}>{e.when.detail}</span>
                </td>
                <td className={`whitespace-nowrap ${tdClass}`}>
                  <span className={`block ${panelStrongClass}`}>{e.payment}</span>
                  <span className={secondLineClass}>{e.scope}</span>
                </td>
                <td className={`whitespace-nowrap ${tdClass}`}>
                  <span
                    className={
                      e.row.is_cancelled
                        ? panelMutedClass
                        : expenseKindTextClass[e.row.expense_kind]
                    }
                  >
                    {e.kind}
                  </span>
                  {e.row.is_cancelled ? (
                    <span className={secondLineClass}>
                      <StatusDot tone="red">Anulado</StatusDot>
                    </span>
                  ) : null}
                </td>
                <td
                  className={`whitespace-nowrap text-right tabular-nums ${tdClass} ${canCancel ? "" : "!pr-0"}`}
                >
                  {e.amount}
                </td>
                {canCancel ? (
                  <td className="w-9 py-2.5 align-top">
                    {/* La ventana de anular vive aquí: sus clics no abren la fila. */}
                    <div
                      className="flex min-w-9 justify-end"
                      onClick={(ev) => ev.stopPropagation()}
                      onKeyDown={(ev) => ev.stopPropagation()}
                    >
                      <ExpenseCancelButton
                        expenseId={e.row.id}
                        conceptLabel={e.concept}
                        isCancelled={e.row.is_cancelled}
                        canCancel={canCancel}
                        variant="icon"
                      />
                    </div>
                  </td>
                ) : null}
              </ClickableTableRow>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
