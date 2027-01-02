"use client";

import { Printer } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { updateAdminOrderStatus } from "@/app/actions/admin/order-status";
import { AdminPortalRoot } from "@/components/admin/AdminPortalRoot";
import {
  STATUS_DOT_CLASS,
  type StatusDotTone,
} from "@/components/admin/StatusDot";
import {
  panelErrorTextClass,
  panelInputClass,
  panelLabelClass,
  panelMutedClass,
  panelSecondaryBtnClass,
  panelStrongClass,
  panelTextareaClass
} from "@/lib/panel-styles";
import { ORDER_CANCELLATION_REASON_MIN_LENGTH } from "@/lib/orders-constants";

const INVOICE_OPTIONS: { value: string; label: string }[] = [
  { value: "paid", label: "Finalizada" },
  { value: "quotation", label: "Cotización" },
  { value: "pending", label: "Pendiente" },
  { value: "cancelled", label: "Anulada" },
  { value: "failed", label: "Fallida" },
];

const STATUS_TONE: Record<string, StatusDotTone> = {
  paid: "green",
  pending: "amber",
  cancelled: "red",
  failed: "red",
  quotation: "gray",
};

export function OrderInvoicePrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className={`${panelSecondaryBtnClass} gap-2 px-4 print:hidden`}
    >
      <Printer
        className={`size-[18px] ${panelMutedClass}`}
        strokeWidth={1.65}
        aria-hidden
      />
      Imprimir
    </button>
  );
}

function CancelInvoiceModal({
  open,
  orderId,
  invoiceRef,
  onClose,
  onSucceeded,
}: {
  open: boolean;
  orderId: string;
  invoiceRef: string;
  onClose: () => void;
  onSucceeded: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [reason, setReason] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (open) {
      setReason("");
      setLocalError(null);
      setPending(false);
    }
  }, [open]);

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
      if (e.key === "Escape" && !pending) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, pending, onClose]);

  if (!open || !mounted) return null;

  const minLen = ORDER_CANCELLATION_REASON_MIN_LENGTH;

  return createPortal(
    <AdminPortalRoot>
      <>
        {/* Backdrop solo sobre el contenido (navbar + sidebar quedan nítidos). */}
        <button
          type="button"
          className="fixed inset-0 z-[100] bg-zinc-950/30 lg:left-64 dark:bg-black/50"
          aria-label="Cerrar"
          onClick={pending ? undefined : onClose}
        />
        {/* Centrado en el workspace (derecha del sidebar en desktop). */}
        <div className="pointer-events-none fixed inset-x-0 bottom-0 top-14 z-[101] flex items-center justify-center p-4 sm:top-16 sm:p-6 lg:left-64">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-invoice-title"
            className="pointer-events-auto relative w-full max-w-md rounded-xl border border-zinc-200 bg-white p-6 shadow-lg shadow-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-900 dark:shadow-black/40"
          >
            <h2
              id="cancel-invoice-title"
              className={`text-xl font-medium ${panelStrongClass}`}
            >
              Anular factura #{invoiceRef}
            </h2>
            <p className={`mt-1.5 text-[15px] leading-relaxed ${panelMutedClass}`}>
              Cuéntanos el motivo de la anulación. Este dato queda registrado
              para auditoría.
            </p>
            <label htmlFor="cancel-reason" className={`mt-5 ${panelLabelClass}`}>
              Motivo
            </label>
            <textarea
              id="cancel-reason"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setLocalError(null);
              }}
              rows={4}
              placeholder="Ej.: cliente pidió devolución, error en el cobro, duplicado…"
              disabled={pending}
              className={`${panelTextareaClass} min-h-[100px] resize-y`}
            />
            {localError ? (
              <p role="alert" className={`mt-2 text-[15px] ${panelErrorTextClass}`}>
                {localError}
              </p>
            ) : null}
            <div className="mt-6 flex flex-row items-center justify-end gap-2">
              <button
                type="button"
                disabled={pending}
                onClick={onClose}
                className={`${panelSecondaryBtnClass} px-4`}
              >
                Volver
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={async () => {
                  const t = reason.trim();
                  if (t.length < minLen) {
                    setLocalError(
                      `Escribe al menos ${minLen} caracteres explicando el motivo.`,
                    );
                    return;
                  }
                  setPending(true);
                  setLocalError(null);
                  const res = await updateAdminOrderStatus(
                    orderId,
                    "cancelled",
                    t,
                  );
                  setPending(false);
                  if (!res.ok) {
                    if (res.error === "reason_required") {
                      setLocalError(
                        `El motivo debe tener al menos ${minLen} caracteres.`,
                      );
                    } else if (res.error === "auth") {
                      setLocalError(
                        "Sesión expirada. Vuelve a iniciar sesión.",
                      );
                    } else if (res.error === "forbidden") {
                      setLocalError(
                        "No tienes permiso para cambiar el estado de la factura.",
                      );
                    } else if (res.error === "stock_restore") {
                      setLocalError(
                        "No se pudo devolver el inventario. Aplica la migración 20260620120000_order_cancel_stock_restore en Supabase e intenta de nuevo.",
                      );
                    } else {
                      setLocalError("No se pudo guardar. Intenta de nuevo.");
                    }
                    return;
                  }
                  onSucceeded();
                }}
                className="inline-flex h-11 items-center justify-center rounded-lg bg-[#b3434a] px-4 text-[15px] font-medium text-white transition-colors hover:bg-[#9c383f] disabled:opacity-50"
              >
                {pending ? "Guardando…" : "Confirmar anulación"}
              </button>
            </div>
          </div>
        </div>
      </>
    </AdminPortalRoot>,
    document.body,
  );
}

export function OrderInvoiceStatusSelect({
  orderId,
  invoiceRef,
  currentStatus,
}: {
  orderId: string;
  invoiceRef: string;
  currentStatus: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [value, setValue] = useState(currentStatus);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);

  useEffect(() => {
    setValue(currentStatus);
  }, [currentStatus]);

  const options =
    currentStatus === "quotation"
      ? INVOICE_OPTIONS.filter(
          (o) => o.value === "quotation" || o.value === "cancelled",
        )
      : INVOICE_OPTIONS.filter((o) => o.value !== "quotation");

  return (
    <>
      <div className="relative">
      <span
        className={`pointer-events-none absolute left-3.5 top-1/2 size-[7px] -translate-y-1/2 rounded-full ${STATUS_DOT_CLASS[STATUS_TONE[value] ?? "gray"]}`}
        aria-hidden
      />
      <select
        aria-label="Estado de la factura"
        disabled={pending}
        value={value}
        onChange={(e) => {
          const v = e.target.value;
          if (v === "cancelled" && currentStatus !== "cancelled") {
            setCancelModalOpen(true);
            return;
          }
          setValue(v);
          startTransition(async () => {
            const res = await updateAdminOrderStatus(orderId, v);
            if (!res.ok) {
              setValue(currentStatus);
              return;
            }
            router.refresh();
          });
        }}
        className={`${panelInputClass} !pl-8`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      </div>

      <CancelInvoiceModal
        open={cancelModalOpen}
        orderId={orderId}
        invoiceRef={invoiceRef}
        onClose={() => setCancelModalOpen(false)}
        onSucceeded={() => {
          setValue("cancelled");
          setCancelModalOpen(false);
          router.refresh();
        }}
      />
    </>
  );
}
