"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { X } from "lucide-react";
import { createPortal } from "react-dom";
import { AdminPortalRoot } from "@/components/admin/AdminPortalRoot";
import {
  CashLateExpenseForm,
  type LateExpenseConceptChoice,
} from "@/components/admin/CashLateExpenseForm";
import {
  panelErrorTextClass,
  panelMutedClass,
  panelSecondaryBtnClass,
  panelStrongClass,
} from "@/lib/panel-styles";

const noSubscription = () => () => {};

/**
 * Botón «Anotar gasto olvidado» del detalle de caja y su ventana. Si ya hay un
 * cierre posterior, la ventana explica por qué no se puede y a dónde ir.
 */
export function CashLateExpenseModal({
  dayLabel,
  sealed,
  errorMessage,
  recordedCount,
  sessionId,
  submissionId,
  concepts,
  expectedCashCents,
  countedCashCents,
  existingLateCashCents,
}: {
  dayLabel: string;
  /** Hay un cierre posterior: este día ya no admite gastos. */
  sealed: boolean;
  /** Error del último intento; abre la ventana para corregirlo. */
  errorMessage: string | null;
  /** Gastos ya anotados en este cierre: cuando sube, se guardó uno. */
  recordedCount: number;
  sessionId: string;
  submissionId: string;
  concepts: LateExpenseConceptChoice[];
  expectedCashCents: number;
  countedCashCents: number;
  existingLateCashCents: number;
}) {
  const isClient = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
  const [open, setOpen] = useState(Boolean(errorMessage));
  const [seenCount, setSeenCount] = useState(recordedCount);
  if (seenCount !== recordedCount) {
    setSeenCount(recordedCount);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className={`${panelSecondaryBtnClass} px-4`}
      >
        Anotar gasto olvidado
      </button>

      {open && isClient
        ? createPortal(
            <AdminPortalRoot>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Cerrar"
                onClick={close}
                className="fixed inset-0 z-[100] cursor-default bg-zinc-950/30 lg:left-64 dark:bg-black/50"
              />
              <div className="pointer-events-none fixed inset-0 z-[101] flex items-center justify-center p-3 sm:p-6 lg:left-64">
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="gasto-olvidado-titulo"
                  className="pointer-events-auto flex max-h-full w-full max-w-xl flex-col overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-lg shadow-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-950 dark:shadow-black/40"
                >
                  <div className="flex shrink-0 items-start justify-between gap-3 px-5 pb-2 pt-5 sm:px-8 sm:pt-6">
                    <div className="min-w-0">
                      <h2
                        id="gasto-olvidado-titulo"
                        className={`text-heading font-medium ${panelStrongClass}`}
                      >
                        Gasto olvidado
                      </h2>
                      <p className={`mt-1 text-body ${panelMutedClass}`}>
                        Cierre del {dayLabel}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={close}
                      aria-label="Cerrar"
                      className="-mr-2 inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                    >
                      <X className="size-5" strokeWidth={1.75} aria-hidden />
                    </button>
                  </div>

                  {sealed ? (
                    <div className="px-5 pb-6 pt-2 sm:px-8 sm:pb-8">
                      <p className={`text-body leading-relaxed ${panelStrongClass}`}>
                        Este día ya quedó sellado porque hay un cierre posterior. Si
                        falta un gasto, regístralo en Gastos.
                      </p>
                      <div className="mt-6 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={close}
                          className={`${panelSecondaryBtnClass} px-4`}
                        >
                          Entendido
                        </button>
                        <Link
                          href="/admin/egresos?nuevo=1"
                          className={`${panelSecondaryBtnClass} px-4`}
                        >
                          Ir a Gastos
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <div className="admin-panel-scroll min-h-0 flex-1 overflow-y-auto px-5 pb-6 pt-2 sm:px-8 sm:pb-8">
                      <p className={`text-body ${panelMutedClass}`}>
                        El cierre no se reabre y el efectivo contado queda igual.
                        Solo se puede anotar hasta que se cierre la caja siguiente.
                      </p>
                      {errorMessage ? (
                        <p role="alert" className={`mt-3 text-body ${panelErrorTextClass}`}>
                          {errorMessage}
                        </p>
                      ) : null}
                      <CashLateExpenseForm
                        sessionId={sessionId}
                        submissionId={submissionId}
                        concepts={concepts}
                        expectedCashCents={expectedCashCents}
                        countedCashCents={countedCashCents}
                        existingLateCashCents={existingLateCashCents}
                        onCancel={close}
                      />
                    </div>
                  )}
                </div>
              </div>
            </AdminPortalRoot>,
            document.body,
          )
        : null}
    </>
  );
}
