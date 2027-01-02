"use client";

import { signOutAdmin } from "@/app/actions/admin/auth";
import { AdminThemeToggle } from "@/components/admin/AdminThemeToggle";
import { LeaveAccountButton } from "@/components/admin/LeaveAccountButton";
import { startInstallApp, useInstallApp } from "@/lib/install-app";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

type Props = {
  displayName: string;
  email: string;
  /** Se dibuja en el servidor para no cargar el generador de avatares aquí. */
  avatar: ReactNode;
  isPlatformOperator?: boolean;
  /** En la administración de Berea no hay una cuenta abierta que configurar. */
  inBackoffice?: boolean;
};

export function AdminUserMenu({
  displayName,
  email,
  avatar,
  isPlatformOperator = false,
  inBackoffice = false,
}: Props) {
  const [open, setOpen] = useState(false);
  const canInstall = useInstallApp().device !== null;
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      const el = wrapRef.current;
      if (el && !el.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex size-11 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-coral)]/50"
        aria-label={`Menú de ${displayName}`}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        {avatar}
      </button>

      {open ? (
        <div
          id="admin-logout-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-logout-title"
          className="absolute right-0 top-full z-[100] mt-2 w-[min(18rem,calc(100vw-2rem))] origin-top-right rounded-lg border border-zinc-200 bg-white p-4 shadow-lg shadow-zinc-950/10 dark:border-zinc-700 dark:bg-zinc-900 dark:shadow-black/40 sm:w-80 sm:p-5"
        >
          <div className="mb-3 min-w-0">
            <p className="truncate text-[15px] font-medium text-zinc-900 dark:text-zinc-100">
              {displayName}
            </p>
            {email ? (
              <p className="truncate text-sm text-zinc-500 dark:text-zinc-400">{email}</p>
            ) : null}
          </div>
          <div className="mb-2 flex items-center justify-between rounded-lg border border-zinc-300 py-0.5 pl-3.5 pr-1.5 text-sm font-medium text-zinc-900 sm:hidden dark:border-zinc-600 dark:bg-zinc-800/80 dark:text-zinc-100">
            Modo claro u oscuro
            <AdminThemeToggle />
          </div>
          {canInstall ? (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                void startInstallApp();
              }}
              className="mb-2 block w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-left text-sm font-medium text-zinc-900 transition hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-800/80 dark:text-zinc-100 dark:hover:bg-zinc-800"
            >
              Instalar la app
            </button>
          ) : null}
          {inBackoffice ? null : (
            <>
              {isPlatformOperator ? (
                <LeaveAccountButton
                  className="mb-2 block w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-left text-sm font-medium text-zinc-900 transition hover:bg-zinc-50 disabled:opacity-60 dark:border-zinc-600 dark:bg-zinc-800/80 dark:text-zinc-100 dark:hover:bg-zinc-800"
                  onClick={() => setOpen(false)}
                >
                  Cambiar de cuenta
                </LeaveAccountButton>
              ) : null}
              <Link
                href="/admin/configuracion"
                onClick={() => setOpen(false)}
                className="mb-2 block rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm font-medium text-zinc-900 transition hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-800/80 dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                Configuración
              </Link>
              <Link
                href="/admin/cuenta"
                onClick={() => setOpen(false)}
                className="block rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm font-medium text-zinc-900 transition hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-800/80 dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                Mi cuenta
              </Link>
            </>
          )}
          <h2
            id="admin-logout-title"
            className="mt-4 text-[17px] font-medium text-zinc-900 dark:text-zinc-100"
          >
            Cerrar sesión
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            ¿Seguro que quieres salir? Vas a tener que volver a iniciar sesión.
          </p>
          <div className="mt-4 flex flex-row items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="inline-flex border border-zinc-300 bg-white font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700 h-11 items-center justify-center rounded-lg px-4 text-[15px] transition-colors"
            >
              Cancelar
            </button>
            <form action={signOutAdmin}>
              <button
                type="submit"
                className="inline-flex border border-transparent bg-[var(--admin-coral)] font-medium text-white hover:bg-[var(--admin-coral-hover)] h-11 items-center justify-center rounded-lg px-4 text-[15px] transition-colors"
              >
                Cerrar sesión
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
