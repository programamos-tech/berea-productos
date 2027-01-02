"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { StaticCopCents } from "@/components/admin/ReportsAnimatedFigures";
import { PaymentTile } from "@/components/admin/IconTile";
import { StatusDot, type StatusDotTone } from "@/components/admin/StatusDot";
import {
  formatVentaFecha,
  isPosQuotation,
  ventaEstadoBadge,
  ventaFormaPagoLabel,
  ventaNumeroReferencia,
} from "@/lib/ventas-sales";
import {
  panelMutedClass,
  panelRowClass,
  panelStrongClass,
  panelThClass,
} from "@/lib/panel-styles";

export type VentaOrderRow = {
  id: string;
  status: string;
  customer_name: string;
  total_cents: number;
  created_at: string | null;
  wompi_reference: string | null;
  wompi_transaction_id?: string | null;
  customer_email: string | null;
  checkout_payment_method?: string | null;
};

const statusTone: Record<string, StatusDotTone> = {
  paid: "green",
  pending: "amber",
  cancelled: "red",
  failed: "red",
  quotation: "gray",
};

const tdClass = "py-3 pr-4 align-middle";

export function VentasSalesTable({
  rows,
  orderListReturnHref,
}: {
  rows: VentaOrderRow[];
  /** Si se pasa, el detalle del pedido vuelve a este listado (misma página y filtros). */
  orderListReturnHref?: string;
}) {
  const router = useRouter();

  if (rows.length === 0) {
    return (
      <p className={`py-16 text-center text-[15px] ${panelMutedClass}`}>
        No hay ventas que coincidan con los filtros.
      </p>
    );
  }

  const items = rows.map((row) => {
    const payment = isPosQuotation(row.wompi_reference)
      ? "Sin pago"
      : ventaFormaPagoLabel(row.wompi_reference, {
          checkoutPaymentMethod: row.checkout_payment_method,
        });
    return {
      id: row.id,
      href: orderListReturnHref
        ? `/admin/orders/${row.id}?returnTo=${encodeURIComponent(orderListReturnHref)}`
        : `/admin/orders/${row.id}`,
      number: ventaNumeroReferencia(row.id, row.wompi_transaction_id ?? null),
      customer: row.customer_name,
      payment,
      tile: (
        <PaymentTile payment={payment} cancelled={row.status === "cancelled"} />
      ),
      status: (
        <StatusDot tone={statusTone[row.status] ?? "gray"}>
          {ventaEstadoBadge(row.status).label}
        </StatusDot>
      ),
      date: formatVentaFecha(row.created_at),
      total: (
        <span
          className={
            row.status === "cancelled"
              ? `line-through ${panelMutedClass}`
              : `font-medium ${panelStrongClass}`
          }
        >
          <StaticCopCents cents={Number(row.total_cents ?? 0)} />
        </span>
      ),
    };
  });

  return (
    <>
      <ul role="list" className="md:hidden">
        {items.map((v) => (
          <li key={v.id} className={`${panelRowClass} first:border-t-0`}>
            <Link
              href={v.href}
              prefetch={false}
              className="flex items-center gap-3 py-3.5"
              aria-label={`Ver factura ${v.number}, ${v.customer}`}
            >
              {v.tile}
              <span className="min-w-0 flex-1">
                <span
                  className={`block truncate text-[15px] font-medium ${panelStrongClass}`}
                >
                  {v.customer}
                </span>
                <span className={`mt-0.5 block text-sm ${panelMutedClass}`}>
                  {v.number} · {v.payment}
                </span>
                <span className={`mt-0.5 block text-sm ${panelMutedClass}`}>
                  {v.date}
                </span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block text-[15px]">{v.total}</span>
                <span className={`mt-0.5 block text-sm ${panelStrongClass}`}>
                  {v.status}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="hidden min-w-0 overflow-x-auto md:block">
        <table className="w-full min-w-[640px] text-left text-[15px]">
          <thead>
            <tr>
              <th className={panelThClass}>Factura</th>
              <th className={panelThClass}>Cliente</th>
              <th className={panelThClass}>Pago</th>
              <th className={panelThClass}>Estado</th>
              <th className={panelThClass}>Fecha</th>
              <th className={`${panelThClass} !pr-0 text-right`}>Total</th>
            </tr>
          </thead>
          <tbody>
            {items.map((v) => (
              <tr
                key={v.id}
                className={`cursor-pointer transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-900/60 ${panelRowClass}`}
                onClick={() => router.push(v.href)}
              >
                <td
                  className={`${tdClass} whitespace-nowrap ${panelMutedClass}`}
                >
                  <span className="flex items-center gap-3.5">
                    {v.tile}
                    <Link
                      href={v.href}
                      prefetch={false}
                      onClick={(e) => e.stopPropagation()}
                      className="underline-offset-2 hover:underline"
                      aria-label={`Ver factura ${v.number}, ${v.customer}`}
                    >
                      {v.number}
                    </Link>
                  </span>
                </td>
                <td
                  className={`${tdClass} max-w-[16rem] truncate ${panelStrongClass}`}
                >
                  {v.customer}
                </td>
                <td
                  className={`${tdClass} whitespace-nowrap ${panelMutedClass}`}
                >
                  {v.payment}
                </td>
                <td className={`${tdClass} ${panelStrongClass}`}>{v.status}</td>
                <td
                  className={`${tdClass} whitespace-nowrap ${panelMutedClass}`}
                >
                  {v.date}
                </td>
                <td className={`${tdClass} whitespace-nowrap !pr-0 text-right`}>
                  {v.total}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
