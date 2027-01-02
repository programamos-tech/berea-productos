"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AdminModuleHeader } from "@/components/admin/AdminModuleHeader";
import { CashRegisterSessionModal } from "@/components/admin/CashRegisterSessionModal";
import type { CashDayBlindSummary } from "@/lib/cash-register";
import {
  panelErrorTextClass,
  panelMutedClass,
  panelSecondaryBtnClass,
} from "@/lib/panel-styles";

const btnClass = `${panelSecondaryBtnClass} px-4`;

type Props = {
  canManage: boolean;
  todayAlreadyClosed: boolean;
  hasOpenSession: boolean;
  todaySessionId: string | null;
  todayLabel: string;
  branchName: string;
  /** Modal activo: abrir o cerrar. */
  modalMode: "open" | "close" | null;
  businessDayLabel: string;
  sessionId?: string;
  openedAtLabel?: string | null;
  openedByLabel?: string | null;
  blind?: CashDayBlindSummary | null;
  errorBanner?: string | null;
  suggestedOpeningFloatCents?: number;
  /** Abrir el modal al cargar cuando toca operar. */
  autoOpenModal?: boolean;
  /** Solo UI: muestra el modal de cierre con datos congelados, sin submit. */
  previewClose?: boolean;
};

export function CashRegisterPageChrome({
  canManage,
  todayAlreadyClosed,
  hasOpenSession,
  todaySessionId,
  branchName,
  modalMode,
  businessDayLabel,
  sessionId,
  openedAtLabel,
  openedByLabel,
  blind,
  errorBanner,
  suggestedOpeningFloatCents = 0,
  autoOpenModal = true,
  previewClose = false,
}: Props) {
  const [panelOpen, setPanelOpen] = useState(Boolean(autoOpenModal && modalMode));

  useEffect(() => {
    if (autoOpenModal && modalMode) setPanelOpen(true);
  }, [autoOpenModal, modalMode]);

  const canOpen = canManage && modalMode === "open" && !previewClose;
  const canClose = canManage && modalMode === "close" && !previewClose;

  const openDisabledReason = canManage ? null : "Sin permiso para gestionar caja";
  const closeDisabledReason = openDisabledReason;

  return (
    <>
      <AdminModuleHeader
        compactOnPhone
        icon="caja"
        title="Caja"
        branchName={branchName}
        subtitle="Apertura, cierre y arqueo del efectivo del día"
        actions={
          <>
            {todayAlreadyClosed && todaySessionId ? (
              <>
                <Link
                  href={`/admin/caja/${todaySessionId}`}
                  className={btnClass}
                >
                  Ver cierre de hoy
                </Link>
                <Link
                  href="/admin/caja?preview=cierre"
                  className={btnClass}
                >
                  Vista previa
                </Link>
              </>
            ) : null}

            {hasOpenSession ? (
              <button
                type="button"
                disabled={!canClose}
                title={closeDisabledReason ?? "Cerrar caja del día"}
                onClick={() => {
                  if (!canClose) return;
                  setPanelOpen(true);
                }}
                className={btnClass}
              >
                Cerrar caja
              </button>
            ) : todayAlreadyClosed ? null : (
              <button
                type="button"
                disabled={!canOpen}
                title={openDisabledReason ?? "Abrir caja del día"}
                onClick={() => {
                  if (!canOpen) return;
                  setPanelOpen(true);
                }}
                className={btnClass}
              >
                Abrir caja
              </button>
            )}
          </>
        }
      />

      {todayAlreadyClosed && !hasOpenSession ? (
        <p className={`text-[15px] ${panelMutedClass}`}>
          La caja de hoy ya cerró. La próxima se puede abrir mañana desde las
          12:00 a. m.
        </p>
      ) : null}

      {errorBanner && !panelOpen ? (
        <p role="alert" className={`text-[15px] ${panelErrorTextClass}`}>
          {errorBanner}
        </p>
      ) : null}

      {modalMode ? (
        <CashRegisterSessionModal
          mode={modalMode}
          businessDayLabel={businessDayLabel}
          sessionId={sessionId}
          openedAtLabel={openedAtLabel}
          openedByLabel={openedByLabel}
          blind={blind}
          errorBanner={errorBanner}
          defaultOpen={panelOpen}
          suggestedOpeningFloatCents={suggestedOpeningFloatCents}
          hideStickyBanner
          previewClose={previewClose}
          onDismissed={() => setPanelOpen(false)}
          onRequestOpen={() => setPanelOpen(true)}
        />
      ) : null}
    </>
  );
}
