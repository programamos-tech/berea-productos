"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { convertQuotationToSaleAction } from "@/app/actions/admin/quotation";
import { AdminPortalRoot } from "@/components/admin/AdminPortalRoot";
import type { PosElectronicMethod } from "@/lib/pos-card-payment";
import {
  panelErrorTextClass,
  panelInputClass as inputClass,
  panelLabelClass,
  panelMutedClass,
  panelPrimaryBtnClass,
  panelSecondaryBtnClass,
  panelStrongClass,
  panelWarnTextClass
} from "@/lib/panel-styles";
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
        setDownloadError("No se pudo descargar el PDF. Intenta de nuevo.");
      }
    });
  }

  return (
    <div className="space-y-2 print:hidden">
      <button
        type="button"
        onClick={() => setFacturarOpen(true)}
        className={`${panelPrimaryBtnClass} h-[52px] w-full`}
      >
        Facturar cotización
      </button>
      <div className="grid grid-cols-2 gap-2">
        <Link
          href={`/admin/ventas/nueva?quotation=${encodeURIComponent(orderId)}`}
          className={`${panelSecondaryBtnClass} w-full`}
        >
          Editar
        </Link>
        <button
          type="button"
          disabled={downloading}
          onClick={downloadQuotationPdf}
          className={`${panelSecondaryBtnClass} w-full`}
        >
          {downloading ? "Generando…" : "Descargar PDF"}
        </button>
      </div>
      {downloadError ? (
        <p role="alert" className={`text-sm ${panelErrorTextClass}`}>
          {downloadError}
        </p>
      ) : null}

      {facturarOpen
        ? createPortal(
        <AdminPortalRoot>
        <div
          className="fixed inset-0 z-[90] flex items-end justify-center overflow-y-auto overscroll-contain bg-zinc-950/30 p-4 dark:bg-black/50 sm:items-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="my-auto max-h-[min(92dvh,40rem)] w-full max-w-md overflow-y-auto rounded-xl border border-zinc-200 bg-white p-6 shadow-lg shadow-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-900 dark:shadow-black/40">
            <h3 className={`text-xl font-medium ${panelStrongClass}`}>
              Facturar cotización #{invoiceRef}
            </h3>
            <p className={`mt-1.5 text-[15px] leading-relaxed ${panelMutedClass}`}>
              Se descuenta stock (local primero, luego bodega) y queda como
              venta pagada. Si no alcanza, se actualiza con lo que hay y la
              factura igual se emite. Total{" "}
              <span className={`font-medium ${panelStrongClass}`}>
                {new Intl.NumberFormat("es-CO", {
                  style: "currency",
                  currency: "COP",
                  maximumFractionDigits: 0,
                }).format(totalCents)}
              </span>
              .
            </p>
            <form action={convertQuotationToSaleAction} className="mt-5 space-y-4">
              <input type="hidden" name="order_id" value={orderId} />
              <div>
                <label className={panelLabelClass}>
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
                      className={panelLabelClass}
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
                    <label className={panelLabelClass}>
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
                    <label className={panelLabelClass}>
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
                  <p className={`text-sm ${panelMutedClass}`}>
                    La venta cuenta hoy. Caja solo se mueve con el abono inicial.
                    El resto queda como deuda.
                  </p>
                  {creditCustomerBlocked ? (
                    <p className={`text-sm ${panelWarnTextClass}`}>
                      Esta cotización está a nombre de Cliente Final. Elige un
                      cliente nominado antes de facturar a crédito.
                    </p>
                  ) : null}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={panelLabelClass}>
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
                      <label className={panelLabelClass}>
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
                  <p className={`text-[15px] ${panelMutedClass}`}>
                    Pendiente:{" "}
                    <span className={`font-medium ${panelStrongClass}`}>
                      {new Intl.NumberFormat("es-CO", {
                        style: "currency",
                        currency: "COP",
                        maximumFractionDigits: 0,
                      }).format(creditPendingCents)}
                    </span>
                  </p>
                  {!creditDownOk && totalCents > 0 ? (
                    <p className={`text-sm ${panelWarnTextClass}`}>
                      El abono debe ser menor al total. Si cubre todo, usa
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
                  className={`${panelPrimaryBtnClass} h-11 flex-1 !text-[15px]`}
                >
                  Confirmar factura
                </button>
                <button
                  type="button"
                  onClick={() => setFacturarOpen(false)}
                  className={`${panelSecondaryBtnClass} px-4`}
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
