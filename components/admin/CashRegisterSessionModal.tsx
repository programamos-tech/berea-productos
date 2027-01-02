"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { loadCashCloseBlindSummary } from "@/app/actions/admin/cash-register";
import { AdminPortalRoot } from "@/components/admin/AdminPortalRoot";
import {
  CashRegisterClosePanel,
  CashRegisterOpenForm,
} from "@/components/admin/CashRegisterForms";
import type { CashDayBlindSummary } from "@/lib/cash-register";
import {
  panelErrorTextClass,
  panelMutedClass,
  panelSecondaryBtnClass,
  panelStrongClass,
} from "@/lib/panel-styles";

export type CashRegisterModalMode = "open" | "close";

type Props = {
  mode: CashRegisterModalMode | null;
  businessDayLabel: string;
  sessionId?: string;
  openedAtLabel?: string | null;
  openedByLabel?: string | null;
  blind?: CashDayBlindSummary | null;
  errorBanner?: string | null;
  defaultOpen?: boolean;
  suggestedOpeningFloatCents?: number;
  /** Oculta la barra sticky al cerrar el modal (la página ya muestra Abrir/Cerrar). */
  hideStickyBanner?: boolean;
  /** Solo UI: no refresca ni permite cerrar de verdad. */
  previewClose?: boolean;
  onDismissed?: () => void;
  onRequestOpen?: () => void;
};

export function CashRegisterSessionModal({
  mode,
  businessDayLabel,
  sessionId,
  openedAtLabel,
  openedByLabel,
  blind,
  errorBanner,
  defaultOpen = true,
  suggestedOpeningFloatCents = 0,
  hideStickyBanner = false,
  previewClose = false,
  onDismissed,
  onRequestOpen,
}: Props) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [dismissed, setDismissed] = useState(!defaultOpen);
  const [liveBlind, setLiveBlind] = useState<CashDayBlindSummary | null>(
    blind ?? null,
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setDismissed(!defaultOpen);
  }, [mode, sessionId, defaultOpen]);

  useEffect(() => {
    setLiveBlind(blind ?? null);
  }, [blind]);

  const open = Boolean(mode) && !dismissed && mounted;

  function dismiss() {
    setDismissed(true);
    onDismissed?.();
  }

  function reopen() {
    setDismissed(false);
    onRequestOpen?.();
  }

  useEffect(() => {
    if (!open || mode !== "close" || !sessionId || previewClose) return;
    let cancelled = false;
    void (async () => {
      const fresh = await loadCashCloseBlindSummary(sessionId);
      if (!cancelled && fresh) setLiveBlind(fresh);
    })();
    router.refresh();
    return () => {
      cancelled = true;
    };
  }, [open, mode, sessionId, router, previewClose]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDismissed(true);
        onDismissed?.();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onDismissed]);

  const subtitle =
    mode === "close"
      ? previewClose
        ? `Vista previa · ${businessDayLabel} (no cierra)`
        : ["Turno abierto", openedAtLabel, openedByLabel]
            .filter(Boolean)
            .join(" · ") || businessDayLabel
      : `Efectivo del día anterior · ${businessDayLabel}`;

  return (
    <>
      {mode && dismissed && !hideStickyBanner ? (
        <div className="sticky top-0 z-20 -mx-3 mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 bg-white px-3 py-3 sm:-mx-4 sm:px-4 md:-mx-6 md:px-6 dark:border-zinc-800 dark:bg-zinc-950">
          <p className={`text-[15px] ${panelStrongClass}`}>
            {mode === "close"
              ? `Caja abierta, ${businessDayLabel}. Cuenta el efectivo cuando termines el día.`
              : `Falta abrir la caja de ${businessDayLabel}.`}
          </p>
          <button
            type="button"
            onClick={reopen}
            className={`${panelSecondaryBtnClass} px-4`}
          >
            {mode === "close" ? "Continuar cierre" : "Abrir caja"}
          </button>
        </div>
      ) : null}

      {open && mode
        ? createPortal(
            <AdminPortalRoot>
            <>
              <button
                type="button"
                className="fixed inset-0 z-[100] bg-zinc-950/30 lg:left-64 dark:bg-black/50"
                aria-label="Cerrar"
                onClick={dismiss}
              />
              <div className="pointer-events-none fixed inset-x-0 bottom-0 top-14 z-[101] flex items-center justify-center p-3 sm:top-16 sm:p-6 lg:left-64">
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="caja-session-modal-title"
                  className={`pointer-events-auto flex max-h-[min(94dvh,960px)] w-full flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-lg shadow-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-950 dark:shadow-black/40 ${
                    mode === "close" ? "max-w-5xl" : "max-w-md"
                  }`}
                >
                  <div className="flex shrink-0 items-start justify-between gap-3 px-6 pb-2 pt-5 sm:px-8 sm:pt-6">
                    <div className="min-w-0">
                      <h2
                        id="caja-session-modal-title"
                        className={`text-[22px] font-medium leading-tight ${panelStrongClass}`}
                      >
                        {mode === "close" ? "Cerrar caja" : "Abrir caja"}
                      </h2>
                      <p className={`mt-1 text-[15px] ${panelMutedClass}`}>
                        {subtitle}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={dismiss}
                      className="-mr-2 inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                      aria-label="Cerrar"
                    >
                      <X className="size-5" strokeWidth={1.65} aria-hidden />
                    </button>
                  </div>

                  {mode === "open" ? (
                    <div className="admin-panel-scroll min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-3 sm:px-8 sm:pb-8">
                      {errorBanner ? (
                        <p role="alert" className={`mb-4 text-[15px] ${panelErrorTextClass}`}>
                          {errorBanner}
                        </p>
                      ) : null}
                      <CashRegisterOpenForm
                        suggestedOpeningFloatCents={suggestedOpeningFloatCents}
                      />
                    </div>
                  ) : sessionId && liveBlind ? (
                    <CashRegisterClosePanel
                      sessionId={sessionId}
                      blind={liveBlind}
                      errorBanner={errorBanner}
                      onDismiss={dismiss}
                      preview={previewClose}
                    />
                  ) : null}
                </div>
              </div>
            </>
            </AdminPortalRoot>,
            document.body,
          )
        : null}
    </>
  );
}
