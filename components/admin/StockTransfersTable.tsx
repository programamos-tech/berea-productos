"use client";

import Link from "next/link";
import { ArrowLeftRight, ArrowRight, ChevronRight } from "lucide-react";
import { ClickableTableRow } from "@/components/admin/ClickableTableRow";
import { IconTile } from "@/components/admin/IconTile";
import { StockTransferStatus } from "@/components/admin/StockTransferStatus";
import {
  panelMutedClass,
  panelRowClass,
  panelSecondaryBtnClass,
  panelStrongClass,
  panelThClass,
} from "@/lib/panel-styles";
import type { StockTransferStatus as Status } from "@/lib/stock-transfers";

export type StockTransferTableRow = {
  id: string;
  code: string;
  from: string;
  to: string;
  status: Status;
  day: string;
  time: string;
  products: number;
  units: number;
  /** Unidades que llegaron; solo en los recibidos. */
  received: number | null;
  canReceive: boolean;
};

const tdClass = "py-3.5 pr-5 align-middle";
const captionClass = `mt-0.5 block text-caption ${panelMutedClass}`;

/** «Guacari → Centro». */
export function TransferRoute({ from, to }: { from: string; to: string }) {
  return (
    <>
      {from}
      <ArrowRight
        className="mx-1.5 inline size-[1.05em] align-[-0.15em] text-zinc-400 dark:text-zinc-500"
        strokeWidth={1.75}
        aria-label="hacia"
      />
      {to}
    </>
  );
}

function TransferTile({ status }: { status: Status }) {
  return (
    <IconTile
      icon={ArrowLeftRight}
      tone={status === "cancelled" ? "muted" : status === "in_transit" ? "deep" : "soft"}
    />
  );
}

function missingLabel(row: StockTransferTableRow): string | null {
  if (row.received === null || row.received >= row.units) return null;
  const missing = row.units - row.received;
  return missing === 1 ? "Faltó 1" : `Faltaron ${missing}`;
}

export function StockTransfersTable({ rows }: { rows: StockTransferTableRow[] }) {
  return (
    <>
      <ul role="list" className="md:hidden">
        {rows.map((row) => {
          const missing = missingLabel(row);
          return (
            <li key={row.id} className={`first:border-t-0 ${panelRowClass}`}>
              <Link
                href={`/admin/traslados/${row.id}`}
                prefetch={false}
                className="flex items-center gap-3 py-4"
              >
                <TransferTile status={row.status} />
                <span className="min-w-0 flex-1">
                  <span
                    className={`block text-body font-medium ${panelStrongClass}`}
                  >
                    <TransferRoute from={row.from} to={row.to} />
                  </span>
                  <span className={captionClass}>
                    {row.day} · {row.time}
                  </span>
                  <span
                    className={`mt-1.5 flex flex-wrap gap-x-3 text-body ${panelStrongClass}`}
                  >
                    <StockTransferStatus status={row.status} />
                    <span className={panelMutedClass}>{row.units} und.</span>
                    {missing ? (
                      <span className={panelMutedClass}>{missing}</span>
                    ) : null}
                  </span>
                </span>
                {row.canReceive ? (
                  <span className={`${panelSecondaryBtnClass} shrink-0 px-4`}>
                    Recibir
                  </span>
                ) : (
                  <ChevronRight
                    className="size-4 shrink-0 text-zinc-400"
                    strokeWidth={1.75}
                    aria-hidden
                  />
                )}
              </Link>
            </li>
          );
        })}
      </ul>

      <table className="hidden w-full text-left md:table">
        <thead>
          <tr>
            <th scope="col" className={`${panelThClass} w-[34%]`}>
              Ruta
            </th>
            <th scope="col" className={`${panelThClass} w-[17%]`}>
              Unidades
            </th>
            <th scope="col" className={`${panelThClass} w-[17%]`}>
              Estado
            </th>
            <th scope="col" className={`${panelThClass} w-[20%]`}>
              Enviado
            </th>
            <th scope="col" className={panelThClass}>
              <span className="sr-only">Acción</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const missing = missingLabel(row);
            return (
              <ClickableTableRow
                key={row.id}
                href={`/admin/traslados/${row.id}`}
                ariaLabel={`Ver traslado ${row.code}, de ${row.from} a ${row.to}`}
                className={panelRowClass}
              >
                <td className={tdClass}>
                  <span className="flex items-center gap-3.5">
                    <TransferTile status={row.status} />
                    <span className="min-w-0">
                      <span className={`block text-body font-medium ${panelStrongClass}`}>
                        <TransferRoute from={row.from} to={row.to} />
                      </span>
                      <span className={captionClass}>{row.code}</span>
                    </span>
                  </span>
                </td>
                <td className={`${tdClass} whitespace-nowrap`}>
                  <span
                    className={`block text-body font-medium tabular-nums ${panelStrongClass}`}
                  >
                    {row.units}
                  </span>
                  <span className={captionClass}>
                    {row.products === 1 ? "1 producto" : `${row.products} productos`}
                  </span>
                </td>
                <td className={`${tdClass} whitespace-nowrap`}>
                  <span className={`block text-body ${panelStrongClass}`}>
                    <StockTransferStatus status={row.status} />
                  </span>
                  {missing ? <span className={captionClass}>{missing}</span> : null}
                </td>
                <td className={`${tdClass} whitespace-nowrap`}>
                  <span className={`block text-body ${panelStrongClass}`}>
                    {row.day}
                  </span>
                  <span className={captionClass}>{row.time}</span>
                </td>
                <td className="py-3.5 text-right align-middle">
                  {row.canReceive ? (
                    <span className={`${panelSecondaryBtnClass} px-4`}>Recibir</span>
                  ) : (
                    <ChevronRight
                      className="ml-auto size-4 text-zinc-400"
                      strokeWidth={1.75}
                      aria-hidden
                    />
                  )}
                </td>
              </ClickableTableRow>
            );
          })}
        </tbody>
      </table>
    </>
  );
}
