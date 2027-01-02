import Link from "next/link";
import { ChevronRight, HandCoins } from "lucide-react";
import { ClickableTableRow } from "@/components/admin/ClickableTableRow";
import { CreditProgress, CreditStatus } from "@/components/admin/CreditStatus";
import { IconTile } from "@/components/admin/IconTile";
import { StaticCopCents } from "@/components/admin/ReportsAnimatedFigures";
import type { CreditListRow } from "@/lib/admin-order-credits";
import { dayAndAge } from "@/lib/day-age";
import {
  panelMutedClass,
  panelRowClass,
  panelStrongClass,
  panelThClass,
} from "@/lib/panel-styles";
import { ventaNumeroReferencia } from "@/lib/ventas-sales";

const tdClass = "py-3.5 pr-5 align-middle";
const captionClass = `block text-caption ${panelMutedClass}`;

export function CreditosTable({
  rows,
  preview = false,
  showStatus = true,
}: {
  rows: CreditListRow[];
  /** Lista de muestra: se ve igual, sin abrir la factura. */
  preview?: boolean;
  /** Se oculta cuando la lista ya está filtrada por un solo estado. */
  showStatus?: boolean;
}) {
  const hrefFor = (row: CreditListRow) =>
    `${preview ? "/admin/modulos/creditos" : "/admin/creditos"}/${row.id}`;
  const list = rows.map((row) => {
    const sold = dayAndAge(row.createdAt);
    return {
      ...row,
      reference: ventaNumeroReferencia(row.id),
      sold,
      last: dayAndAge(row.lastPaymentAt),
    };
  });

  const tile = (row: CreditListRow) => (
    <IconTile
      icon={HandCoins}
      tone={
        row.uiStatus === "cancelled"
          ? "muted"
          : row.pendingCents > 0
            ? "deep"
            : "soft"
      }
    />
  );

  return (
    <>
      <ul role="list" className="md:hidden">
        {list.map((row) => (
          <li key={row.id} className={`first:border-t-0 ${panelRowClass}`}>
            <Link
              href={hrefFor(row)}
              prefetch={false}
              className="flex items-start gap-3 py-4"
            >
              {tile(row)}
              <span className="min-w-0 flex-1">
                <span className="flex items-start justify-between gap-3">
                  <span
                    className={`min-w-0 break-words text-body font-medium ${panelStrongClass}`}
                  >
                    {row.customerName}
                  </span>
                  <span
                    className={`shrink-0 text-body font-medium tabular-nums ${panelStrongClass}`}
                  >
                    {row.uiStatus === "cancelled" ? (
                      "—"
                    ) : (
                      <StaticCopCents cents={row.pendingCents} />
                    )}
                  </span>
                </span>
                <span className={`mt-0.5 ${captionClass}`}>
                  Factura {row.reference}
                  {row.sold ? ` · ${row.sold.day}` : ""}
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
                  <span>
                    Abonó <StaticCopCents cents={row.paidCents} /> de{" "}
                    <StaticCopCents cents={row.totalCents} />
                  </span>
                  {showStatus ? (
                    <span className={panelStrongClass}>
                      <CreditStatus status={row.uiStatus} />
                    </span>
                  ) : (
                    <span>{row.last ? row.last.ago : "Sin abonos"}</span>
                  )}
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
              Cliente
            </th>
            <th scope="col" className={panelThClass}>
              Último abono
            </th>
            <th scope="col" className={`${panelThClass} w-[22%]`}>
              Abonado
            </th>
            {showStatus ? (
              <th scope="col" className={panelThClass}>
                Estado
              </th>
            ) : null}
            <th scope="col" className={`${panelThClass} text-right`}>
              Debe
            </th>
            <th scope="col" className={panelThClass}>
              <span className="sr-only">Abrir</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {list.map((row) => (
            <ClickableTableRow
              key={row.id}
              href={hrefFor(row)}
              ariaLabel={`Ver crédito de ${row.customerName}, factura ${row.reference}`}
              className={panelRowClass}
            >
              <td className={tdClass}>
                <span className="flex items-center gap-3.5">
                  {tile(row)}
                  <span className="min-w-0">
                    <span
                      className={`line-clamp-2 break-words text-body font-medium ${panelStrongClass}`}
                    >
                      {row.customerName}
                    </span>
                    <span className={`mt-0.5 ${captionClass}`}>
                      Factura {row.reference}
                      {row.sold ? ` · ${row.sold.day}` : ""}
                    </span>
                  </span>
                </span>
              </td>
              <td className={tdClass}>
                <span
                  className={`block whitespace-nowrap text-body ${panelStrongClass}`}
                >
                  {row.last ? row.last.ago : "Sin abonos"}
                </span>
                <span className={`mt-0.5 ${captionClass}`}>
                  {row.last
                    ? row.last.day
                    : row.sold
                      ? `Vendida ${row.sold.ago.toLowerCase()}`
                      : ""}
                </span>
              </td>
              <td className={tdClass}>
                <span
                  className={`block text-body tabular-nums ${panelStrongClass}`}
                >
                  <StaticCopCents cents={row.paidCents} />{" "}
                  <span
                    className={`whitespace-nowrap text-caption ${panelMutedClass}`}
                  >
                    de <StaticCopCents cents={row.totalCents} />
                  </span>
                </span>
                <span className="mt-2 block">
                  <CreditProgress
                    paidCents={row.paidCents}
                    totalCents={row.totalCents}
                  />
                </span>
              </td>
              {showStatus ? (
                <td className={`${tdClass} text-body ${panelStrongClass}`}>
                  <CreditStatus status={row.uiStatus} />
                </td>
              ) : null}
              <td
                className={`${tdClass} whitespace-nowrap text-right text-heading font-medium tabular-nums ${panelStrongClass}`}
              >
                {row.uiStatus === "cancelled" ? (
                  "—"
                ) : (
                  <StaticCopCents cents={row.pendingCents} />
                )}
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
