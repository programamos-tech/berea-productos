"use client";

import { createPortal } from "react-dom";
import { useAdminTheme } from "@/components/admin/AdminThemeProvider";

/** Pantalla de carga: los corchetes de Berea que respiran y, debajo, a dónde se va. */
export function BereaLoading({ label }: { label: string }) {
  const theme = useAdminTheme()?.resolved ?? "light";
  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      data-admin-theme={theme}
      className="berea-loading fixed inset-0 z-[300] flex flex-col items-center justify-center gap-5 bg-white px-6 dark:bg-zinc-950"
      role="status"
      aria-live="assertive"
      aria-busy="true"
      aria-label={`Cargando ${label}`}
    >
      <svg
        viewBox="0 0 64 32"
        className="h-8 w-16 overflow-visible text-[var(--admin-coral)] dark:text-[#b79cf6]"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.25}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path className="berea-loading-left" d="M23 7 12 16l11 9" />
        <path className="berea-loading-right" d="m41 7 11 9-11 9" />
      </svg>
      <p className="max-w-full truncate text-body text-zinc-500 dark:text-zinc-400" aria-hidden>
        {label}
      </p>
    </div>,
    document.body,
  );
}
