"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { convertQuotationToSaleAction } from "@/app/actions/admin/quotation";
import { AdminPortalRoot } from "@/components/admin/AdminPortalRoot";
import { productInputClass as inputClass } from "@/components/admin/product-form-primitives";
import type { PosElectronicMethod } from "@/lib/pos-card-payment";
import { adminButtonCancelClass } from "@/lib/admin-ui";
import { isDefaultPosCustomerName } from "@/lib/pos-default-customer";

/** Acciones de cotización: facturar y descargar PDF membretado. */
export function OrderQuotationActions({
  orderId,
  invoiceRef,
  totalCents,
  customerName,
  canUseCredit = true,
}: {
  orderId: string;
  invoiceRef: string;
  /** Reservado para reactivar envío por correo. */
  customerEmail?: string | null;
  customerName?: string | null;
  totalCents: number;
  canUseCredit?: boolean;
}) {
  const [facturarOpen, setFacturarOpen] = useState(false);
  const [payment, setPayment] = useState<
    "cash" | "transfer" | "card" | "mixed" | "credit"
  >("cash");
  const [mixedElectronic, setMixedElectronic] =
    useState<PosElectronicMethod>("transfer");
  const [mixedCash, setMixedCash] = useState("");
  const [mixedTransfer, setMixedTransfer] = useState("");
  const [creditCash, setCreditCash] = useState("");
  const [creditTransfer, setCreditTransfer] = useState("");
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [downloading, startDownload] = useTransition();

  const creditCashCents = Math.max(0, Math.floor(Number(creditCash) || 0));
  const creditTransferCents = Math.max(0, Math.floor(Number(creditTransfer) || 0));
  const creditDownCents = creditCashCents + creditTransferCents;
  const creditPendingCents = Math.max(0, totalCents - creditDownCents);
  const creditCustomerBlocked = isDefaultPosCustomerName(customerName ?? "");
  const creditDownOk = creditDownCents < totalCents;

  function downloadQuotationPdf() {
    setDownloadError(null);
    startDownload(async () => {
      try {
        const res = await fetch(`/admin/orders/${orderId}/cotizacion`, {
          method: "GET",
          credentials: "same-origin",
        });
        if (!res.ok) {
          const text = await res.text().catch(() => "");
          setDownloadError(
            text.trim() || "No se pudo generar el PDF de la cotización.",
          );
          return;
        }
        const blob = await res.blob();
        const cd = res.headers.get("Content-Disposition") ?? "";
        const match = /filename="([^"]+)"/i.exec(cd);
        const filename =
          match?.[1] ?? `Cotizacion_${invoiceRef}_AleyaShop.pdf`;
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      } catch {
        setDownloadError("No se pudo descargar el PDF. Intentá de nuevo.");
      }
    });
  }

  return (
    <div className="space-y-2 print:hidden">
      <Link
        href={`/admin/ventas/nueva?quotation=${encodeURIComponent(orderId)}`}
        className={`${adminButtonCancelClass} inline-flex w-full items-center justify-center px-4 py-2`}
      >
        Editar cotización
      </Link>
      <button
        type="button"
        onClick={() => setFacturarOpen(true)}
        className="inline-flex w-full items-center justify-center rounded-lg border border-[var(--admin-coral)] bg-[var(--admin-coral)] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:border-[var(--admin-coral-hover)] hover:bg-[var(--admin-coral-hover)]"
      >
        Facturar cotización
      </button>
      <button
        type="button"
        disabled={downloading}
        onClick={downloadQuotationPdf}
        className="inline-flex w-full items-center justify-center rounded-lg border border-zinc-200 bg-white px-4 py-2 text-sm font-semibold text-zinc-800 transition hover:bg-zinc-50 disabled:opacity-60 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-800"
      >
        {downloading ? "Generando PDF…" : "Descargar PDF"}
      </button>
      {downloadError ? (
        <p className="text-xs text-red-700 dark:text-red-300">{downloadError}</p>
      ) : null}

      {facturarOpen
        ? createPortal(
        <AdminPortalRoot>
        <div
          className="fixed inset-0 z-[90] flex items-end justify-center overflow-y-auto overscroll-contain bg-zinc-950/50 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="my-auto max-h-[min(92dvh,40rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-5 shadow-xl dark:border-zinc-700 dark:bg-zinc-900">
            <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Facturar cotización #{invoiceRef}
            </h3>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
              Se descuenta stock (local primero, luego bodega) y queda como
              venta pagada. Si no alcanza, se actualiza con lo que hay y la
              factura igual se emite. Total{" "}
              <span className="font-semibold tabular-nums">
                {new Intl.NumberFormat("es-CO", {
                  style: "currency",
                  currency: "COP",
                  maximumFractionDigits: 0,
                }).format(totalCents)}
              </span>
              .
            </p>
            <form action={convertQuotationToSaleAction} className="mt-4 space-y-3">
              <input type="hidden" name="order_id" value={orderId} />
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
                  Método de pago
                </label>
                <select
                  name="payment_method"
                  value={payment}
                  onChange={(e) =>
                    setPayment(
                      e.target.value as
                        | "cash"
                        | "transfer"
                        | "card"
                        | "mixed"
                        | "credit",
                    )
                  }
                  className={inputClass}
                >
                  <option value="cash">Efectivo</option>
                  <option value="transfer">Transferencia</option>
                  <option value="card">Datáfono</option>
                  <option value="mixed">Mixto</option>
                  {canUseCredit ? <option value="credit">Crédito</option> : null}
                </select>
              </div>
              {payment === "mixed" ? (
                <div className="grid grid-cols-2 gap-2">
                  <div className="col-span-2">
                    <label
                      htmlFor="quotation-mixed-electronic"
                      className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-zinc-500"
                    >
                      La otra parte entra por
                    </label>
                    <select
                      id="quotation-mixed-electronic"
                      name="mixed_electronic_method"
                      value={mixedElectronic}
                      onChange={(e) =>
                        setMixedElectronic(e.target.value as PosElectronicMethod)
                      }
                      className={inputClass}
                    >
                      <option value="transfer">Transferencia</option>
                      <option value="card">Datáfono</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
                      Efectivo
                    </label>
                    <input
                      name="mixed_cash_cents"
                      type="number"
                      min={0}
                      required
                      value={mixedCash}
                      onChange={(e) => setMixedCash(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
                      {mixedElectronic === "card" ? "Datáfono" : "Transferencia"}
                    </label>
                    <input
                      name="mixed_transfer_cents"
                      type="number"
                      min={0}
                      required
                      value={mixedTransfer}
                      onChange={(e) => setMixedTransfer(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
              ) : (
                <>
                  <input type="hidden" name="mixed_cash_cents" value="0" />
                  <input type="hidden" name="mixed_transfer_cents" value="0" />
                </>
              )}
              {payment === "credit" ? (
                <div className="space-y-3">
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    La venta cuenta hoy. Caja solo se mueve con el abono inicial.
                    El resto queda como deuda.
                  </p>
                  {creditCustomerBlocked ? (
                    <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                      Esta cotización está a nombre de Cliente Final. Elegí un
                      cliente nominado antes de facturar a crédito.
                    </p>
                  ) : null}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
                        Abono efectivo
                      </label>
                      <input
                        name="credit_cash_cents"
                        type="number"
                        min={0}
                        value={creditCash}
                        onChange={(e) => setCreditCash(e.target.value)}
                        className={inputClass}
                        placeholder="0"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
                        Abono transferencia
                      </label>
                      <input
                        name="credit_transfer_cents"
                        type="number"
                        min={0}
                        value={creditTransfer}
                        onChange={(e) => setCreditTransfer(e.target.value)}
                        className={inputClass}
                        placeholder="0"
                      />
                    </div>
                  </div>
                  <p className="text-sm tabular-nums text-zinc-700 dark:text-zinc-300">
                    Pendiente:{" "}
                    <span className="font-semibold">
                      {new Intl.NumberFormat("es-CO", {
                        style: "currency",
                        currency: "COP",
                        maximumFractionDigits: 0,
                      }).format(creditPendingCents)}
                    </span>
                  </p>
                  {!creditDownOk && totalCents > 0 ? (
                    <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                      El abono tiene que ser menor al total. Si cubre todo, usá
                      Efectivo, Transferencia, Datáfono o Mixto.
                    </p>
                  ) : null}
                </div>
              ) : (
                <>
                  <input type="hidden" name="credit_cash_cents" value="0" />
                  <input type="hidden" name="credit_transfer_cents" value="0" />
                </>
              )}
              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  disabled={
                    payment === "credit" &&
                    (creditCustomerBlocked || !creditDownOk)
                  }
                  className="flex-1 rounded-lg border border-[var(--admin-coral)] bg-[var(--admin-coral)] py-2.5 text-sm font-semibold text-white transition hover:border-[var(--admin-coral-hover)] hover:bg-[var(--admin-coral-hover)] disabled:opacity-50"
                >
                  Confirmar factura
                </button>
                <button
                  type="button"
                  onClick={() => setFacturarOpen(false)}
                  className={adminButtonCancelClass}
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
        </AdminPortalRoot>,
        document.body,
      )
        : null}
    </div>
  );
}
