"use client";

import { X } from "lucide-react";
import { useEffect, useId, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AdminPortalRoot } from "@/components/admin/AdminPortalRoot";
import { panelStrongClass } from "@/lib/panel-styles";

/** Ventana del panel. Se monta al abrirla; Escape y el fondo la cierran. */
export function PanelModal({
  title,
  description,
  onClose,
  children,
}: {
  title: string;
  description?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  const titleId = useId();

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return createPortal(
    <AdminPortalRoot>
      <button
        type="button"
        tabIndex={-1}
        aria-label="Cerrar"
        onClick={onClose}
        className="fixed inset-0 z-[100] cursor-default bg-zinc-950/30 lg:left-64 dark:bg-black/50"
      />
      <div className="pointer-events-none fixed inset-0 z-[101] flex items-center justify-center p-3 sm:p-6 lg:left-64">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="pointer-events-auto flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-lg border border-zinc-200 bg-white text-left shadow-lg shadow-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-950 dark:shadow-black/40"
        >
          <div className="flex shrink-0 items-start justify-between gap-3 px-5 pb-4 pt-5 sm:px-6">
            <div className="min-w-0">
              <h2
                id={titleId}
                className={`text-heading font-medium ${panelStrongClass}`}
              >
                {title}
              </h2>
              {description}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="-mr-2 inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <X className="size-5" strokeWidth={1.75} aria-hidden />
            </button>
          </div>
          <div className="admin-panel-scroll min-h-0 flex-1 overflow-y-auto px-5 pb-5 sm:px-6 sm:pb-6">
            {children}
          </div>
        </div>
      </div>
    </AdminPortalRoot>,
    document.body,
  );
}
