"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  cancelStockTransfer,
  receiveStockTransfer,
} from "@/app/actions/admin/stock-transfers";
import { AdminFormSubmitButton } from "@/components/admin/AdminFormSubmitButton";
import { PanelModal } from "@/components/admin/PanelModal";
import { QuantityStepper } from "@/components/admin/QuantityStepper";
import {
  panelErrorTextClass,
  panelLabelClass,
  panelMutedClass,
  panelPrimaryBtnClass,
  panelRowClass,
  panelSecondaryBtnClass,
  panelStrongClass,
  panelTextareaClass,
  panelWarnTextClass,
} from "@/lib/panel-styles";
import type { StockTransferStatus } from "@/lib/stock-transfers";

export type TransferDetailLine = {
  productId: string;
  name: string;
  reference: string;
  sent: number;
  received: number;
};

function unitsLabel(n: number) {
  return `${n} ${n === 1 ? "unidad" : "unidades"}`;
}

/** Productos del traslado, con la llegada y la anulación si sigue en camino. */
export function StockTransferDetail({
  transferId,
  submissionId,
  status,
  lines,
  fromName,
  toName,
  canReceive,
  canCancel,
  children,
}: {
  transferId: string;
  submissionId: string;
  status: StockTransferStatus;
  lines: TransferDetailLine[];
  fromName: string;
  toName: string;
  canReceive: boolean;
  canCancel: boolean;
  /** Estado, quién envió y quién recibió. */
  children: ReactNode;
}) {
  const [counted, setCounted] = useState<Record<string, number | null>>({});
  const [cancelOpen, setCancelOpen] = useState(false);
  const [note, setNote] = useState("");

  const sent = lines.reduce((sum, line) => sum + line.sent, 0);
  const countOf = (line: TransferDetailLine) => counted[line.productId] ?? null;
  const pendingLines = lines.filter((line) => countOf(line) === null).length;
  const invalid = lines.some((line) => (countOf(line) ?? 0) > line.sent);
  const arrived = lines.reduce((sum, line) => sum + (countOf(line) ?? 0), 0);
  const allArrived = lines.every((line) => countOf(line) === line.sent);
  const ready = pendingLines === 0 && !invalid && arrived > 0;
  const received = lines.reduce((sum, line) => sum + line.received, 0);

  return (
    <div
      className={`mt-5 grid gap-y-8 pt-6 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start lg:gap-x-10 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-x-14 ${panelRowClass}`}
    >
      <section className="min-w-0">
        {canReceive ? (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1 basis-60">
              <h2 className={`text-heading font-medium ${panelStrongClass}`}>
                ¿Cuánto llegó?
              </h2>
              <p className={`mt-0.5 text-body ${panelMutedClass}`}>
                Lo que no llegue vuelve a {fromName}.
              </p>
            </div>
            <button
              type="button"
              disabled={allArrived}
              onClick={() =>
                setCounted(
                  Object.fromEntries(
                    lines.map((line) => [line.productId, line.sent]),
                  ),
                )
              }
              className={`${panelSecondaryBtnClass} gap-2 px-4`}
            >
              <Check className="size-4" strokeWidth={1.75} aria-hidden />
              Llegó todo
            </button>
          </div>
        ) : null}

        {lines.length === 0 ? (
          <p className={`py-10 text-center text-body ${panelMutedClass}`}>
            No hay productos en este traslado.
          </p>
        ) : (
          <ul role="list">
            {lines.map((line) => {
              const count = countOf(line);
              const missing =
                status === "received"
                  ? line.sent - line.received
                  : count === null
                    ? 0
                    : line.sent - count;
              return (
                <li
                  key={line.productId}
                  className={`flex flex-wrap items-center justify-end gap-x-5 gap-y-2 py-3.5 first:border-t-0 ${panelRowClass}`}
                >
                  <div className="min-w-0 flex-1 basis-56">
                    <Link
                      href={`/admin/products/${line.productId}`}
                      prefetch={false}
                      className={`break-words text-body font-medium hover:underline ${panelStrongClass}`}
                    >
                      {line.name}
                    </Link>
                    {line.reference ? (
                      <p className={`text-caption ${panelMutedClass}`}>
                        {line.reference}
                      </p>
                    ) : null}
                  </div>
                  <div className="text-right">
                    <p
                      className={`whitespace-nowrap text-body tabular-nums ${
                        canReceive ? panelMutedClass : `font-medium ${panelStrongClass}`
                      }`}
                    >
                      {canReceive
                        ? `Salieron ${line.sent}`
                        : status === "received"
                          ? unitsLabel(line.received)
                          : unitsLabel(line.sent)}
                    </p>
                    {missing > 0 ? (
                      <p className={`text-caption ${panelWarnTextClass}`}>
                        {missing === 1 ? "Falta 1" : `Faltan ${missing}`}
                        {status === "received" ? ` de ${line.sent}` : ""}
                      </p>
                    ) : missing < 0 ? (
                      <p className={`text-caption ${panelErrorTextClass}`}>
                        Más de lo enviado
                      </p>
                    ) : null}
                  </div>
                  {canReceive ? (
                    <QuantityStepper
                      value={count}
                      max={line.sent}
                      label={line.name}
                      onChange={(next) =>
                        setCounted((current) => ({
                          ...current,
                          [line.productId]: next,
                        }))
                      }
                    />
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <aside className="min-w-0 lg:sticky lg:top-24">
        <p className={`text-body ${panelMutedClass}`}>
          {canReceive ? "Llegaron" : status === "received" ? "Recibidas" : "Enviadas"}
        </p>
        <p
          className={`mt-1 text-title font-medium tabular-nums ${panelStrongClass}`}
        >
          {canReceive
            ? `${arrived} de ${sent}`
            : status === "received" && received < sent
              ? `${received} de ${sent}`
              : unitsLabel(sent)}
        </p>

        {canReceive ? (
          <form action={receiveStockTransfer} className="mt-5">
            <input type="hidden" name="transfer_id" value={transferId} />
            <input
              type="hidden"
              name="submission_id"
              value={`${submissionId}-receive`}
            />
            <input
              type="hidden"
              name="items_json"
              value={JSON.stringify(
                lines.map((line) => ({
                  product_id: line.productId,
                  quantity: countOf(line) ?? 0,
                })),
              )}
            />
            <AdminFormSubmitButton
              disabled={!ready}
              pendingLabel="Recibiendo…"
              className={`${panelPrimaryBtnClass} h-12 w-full`}
            >
              Confirmar llegada
            </AdminFormSubmitButton>
            {pendingLines > 0 ? (
              <p className={`mt-2 text-caption ${panelMutedClass}`}>
                {pendingLines === 1
                  ? "Falta contar 1 producto."
                  : `Faltan ${pendingLines} productos por contar.`}
              </p>
            ) : arrived < 1 ? (
              <p className={`mt-2 text-caption ${panelWarnTextClass}`}>
                Si no llegó nada, anula el traslado.
              </p>
            ) : null}
          </form>
        ) : status === "in_transit" ? (
          <p className={`mt-3 text-body ${panelMutedClass}`}>
            En {toName} deben confirmar cuánto llegó.
          </p>
        ) : null}
        {canCancel ? (
          <button
            type="button"
            onClick={() => setCancelOpen(true)}
            aria-haspopup="dialog"
            className={`${panelSecondaryBtnClass} mt-3 w-full px-4`}
          >
            Anular traslado
          </button>
        ) : null}

        <div className={`mt-6 pt-5 ${panelRowClass}`}>{children}</div>
      </aside>

      {cancelOpen ? (
        <PanelModal
          title="Anular traslado"
          onClose={() => setCancelOpen(false)}
          description={
            <p className={`mt-1 text-body ${panelMutedClass}`}>
              {sent === 1 ? "La unidad vuelve" : `Las ${sent} unidades vuelven`} a{" "}
              {fromName}. No se puede deshacer.
            </p>
          }
        >
          <form action={cancelStockTransfer}>
            <input type="hidden" name="transfer_id" value={transferId} />
            <input
              type="hidden"
              name="submission_id"
              value={`${submissionId}-cancel`}
            />
            <label htmlFor="traslado-motivo" className={panelLabelClass}>
              Motivo
            </label>
            <textarea
              id="traslado-motivo"
              name="notes"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Queda guardado en el traslado"
              className={panelTextareaClass}
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelOpen(false)}
                className={`${panelSecondaryBtnClass} px-4`}
              >
                Volver
              </button>
              <AdminFormSubmitButton
                disabled={note.trim().length < 1}
                pendingLabel="Anulando…"
                className="inline-flex h-11 items-center justify-center rounded-lg bg-[#b3434a] px-4 text-body font-medium text-white transition-colors hover:bg-[#9c383f] disabled:opacity-50"
              >
                Sí, anular
              </AdminFormSubmitButton>
            </div>
          </form>
        </PanelModal>
      ) : null}
    </div>
  );
}
