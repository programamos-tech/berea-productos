"use client";
/* eslint-disable @next/next/no-img-element -- Enlace temporal privado; next/image no aplica. */

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  approvePlatformReceiptAction,
  platformReceiptUrlAction,
  rejectPlatformReceiptAction,
} from "@/app/actions/admin/platform-billing";
import { PanelModal } from "@/components/admin/PanelModal";
import {
  panelErrorTextClass,
  panelInputClass,
  panelLabelClass,
  panelLinkClass,
  panelMutedClass,
  panelPrimaryBtnClass,
  panelSecondaryBtnClass,
} from "@/lib/panel-styles";

type Props = { receiptId: string; title: string };

function ReceiptModal({ receiptId, title, onClose }: Props & { onClose: () => void }) {
  const router = useRouter();
  const [file, setFile] = useState<{ url: string; isPdf: boolean } | null | undefined>();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    platformReceiptUrlAction(receiptId)
      .catch(() => null)
      .then((result) => {
        if (alive) setFile(result);
      });
    return () => {
      alive = false;
    };
  }, [receiptId]);

  async function submit() {
    if (pending || (rejecting && !reason.trim())) return;
    setPending(true);
    setFailed(false);
    try {
      const result = rejecting
        ? await rejectPlatformReceiptAction(receiptId, reason)
        : await approvePlatformReceiptAction(receiptId);
      if (result.ok) {
        onClose();
        router.refresh();
        return;
      }
    } catch {
      // Se avisa abajo.
    }
    setFailed(true);
    setPending(false);
  }

  return (
    <PanelModal
      title="Comprobante"
      onClose={pending ? () => {} : onClose}
      description={<p className={`mt-1 text-body ${panelMutedClass}`}>{title}</p>}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        {file && !file.isPdf ? (
          <img
            src={file.url}
            alt="Comprobante que subió el cliente"
            className="mx-auto max-h-[46dvh] rounded-lg border border-zinc-200 object-contain dark:border-zinc-700"
          />
        ) : null}
        <p className={`mt-2 text-body ${panelMutedClass}`}>
          {file ? (
            <a
              href={file.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex min-h-11 items-center ${panelLinkClass}`}
            >
              {file.isPdf ? "Abrir el PDF" : "Ver en grande"}
            </a>
          ) : file === null ? (
            "No se pudo abrir el archivo. Inténtalo otra vez."
          ) : (
            "Abriendo…"
          )}
        </p>
        {rejecting ? (
          <label className="mt-3 block">
            <span className={panelLabelClass}>¿Por qué no sirve? El cliente lo va a leer.</span>
            <input
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              autoComplete="off"
              autoFocus
              maxLength={200}
              placeholder="Ej. El valor no coincide"
              className={panelInputClass}
            />
          </label>
        ) : null}
        {failed ? (
          <p role="alert" className={`mt-3 text-body ${panelErrorTextClass}`}>
            No se pudo. Actualiza la página e inténtalo otra vez.
          </p>
        ) : null}
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => setRejecting((on) => !on)}
            className={`${panelSecondaryBtnClass} px-4`}
          >
            {rejecting ? "Volver" : "Rechazar"}
          </button>
          <button
            type="submit"
            disabled={pending || (rejecting && !reason.trim())}
            className={
              rejecting
                ? "inline-flex h-11 flex-1 items-center justify-center rounded-lg bg-[#b3434a] px-4 text-body font-medium text-white transition-colors hover:bg-[#9c383f] disabled:opacity-50"
                : `${panelPrimaryBtnClass} h-11 flex-1`
            }
          >
            {pending ? "Un momento…" : rejecting ? "Rechazar comprobante" : "Confirmar pago"}
          </button>
        </div>
      </form>
    </PanelModal>
  );
}

/** Abre el comprobante que subió el cliente para confirmarlo o rechazarlo. */
export function PlatformReceiptButton(props: Props) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={`${panelPrimaryBtnClass} h-11 whitespace-nowrap !px-4 !text-[15px] max-md:flex-1`}
      >
        Ver comprobante
      </button>
      {open ? <ReceiptModal {...props} onClose={close} /> : null}
    </>
  );
}
