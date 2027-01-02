"use client";

import { Upload } from "lucide-react";
import { useRef, useState } from "react";
import {
  confirmReceiptAction,
  startReceiptUploadAction,
} from "@/app/actions/admin/account-payment";
import { panelErrorTextClass, panelMutedClass, panelPrimaryBtnClass } from "@/lib/panel-styles";
import { RECEIPT_ACCEPT, RECEIPT_MAX_BYTES, receiptExtension } from "@/lib/receipt-file";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const RETRY = "No se pudo subir. Revisa tu conexión e inténtalo otra vez.";

/** Sube el comprobante apenas lo eligen. Al confirmarse, la página muestra el sistema activo. */
export function AccountReceiptForm({ blocked }: { blocked: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(file: File): Promise<string | null> {
    if (!receiptExtension(file.type)) return "Sube una foto o un PDF.";
    if (file.size > RECEIPT_MAX_BYTES) return "El archivo pesa más de 15 MB.";
    const ticket = await startReceiptUploadAction(file.type, file.size);
    if ("error" in ticket) return ticket.error;
    const { error: uploadError } = await createSupabaseBrowserClient()
      .storage.from("platform-receipts")
      .uploadToSignedUrl(ticket.path, ticket.token, file, { contentType: file.type });
    if (uploadError) return RETRY;
    return (await confirmReceiptAction(ticket.path)).error;
  }

  async function choose(file: File | undefined) {
    if (!file || pending) return;
    setPending(true);
    setError(null);
    let problem: string | null = RETRY;
    try {
      problem = await send(file);
    } catch {
      // Se avisa abajo.
    }
    setError(problem);
    setPending(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div>
      <p className={`mt-0.5 text-body ${panelMutedClass}`}>
        {blocked ? "El sistema se activa de inmediato." : "Una foto, una captura o un PDF."}
      </p>
      <input
        ref={inputRef}
        type="file"
        accept={RECEIPT_ACCEPT}
        aria-label="Comprobante de pago"
        tabIndex={-1}
        className="sr-only"
        onChange={(event) => void choose(event.target.files?.[0])}
      />
      <button
        type="button"
        disabled={pending}
        onClick={() => inputRef.current?.click()}
        className={`${panelPrimaryBtnClass} mt-4 h-12 w-full gap-2`}
      >
        <Upload className="size-4" strokeWidth={1.75} aria-hidden />
        {pending ? "Subiendo…" : "Subir comprobante"}
      </button>
      {error ? (
        <p role="alert" className={`mt-3 text-body ${panelErrorTextClass}`}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
