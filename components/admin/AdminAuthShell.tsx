/* eslint-disable @next/next/no-img-element -- SVG local; next/image no lo optimiza. */
import type { ReactNode } from "react";
import { AdminThemeToggle } from "@/components/admin/AdminThemeToggle";

/** Marco de la entrada al panel: logo, formulario y pie, centrados sobre blanco. */
export function AdminAuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-between gap-10 bg-white px-6 py-12 text-zinc-900 antialiased dark:bg-zinc-950 dark:text-zinc-100">
      <AdminThemeToggle className="absolute right-3 top-3 sm:right-5 sm:top-5" />
      <span aria-hidden />
      <main className="flex w-full max-w-[360px] flex-col gap-10">
        <img
          src="/berea/logo-fondo-claro.svg"
          alt="Berea, sistemas comerciales"
          className="h-[76px] w-[210px] self-center dark:hidden"
        />
        <img
          src="/berea/logo-fondo-oscuro.svg"
          alt="Berea, sistemas comerciales"
          className="hidden h-[76px] w-[210px] self-center dark:block"
        />
        {children}
      </main>
      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        Hecho en Sincelejo, Colombia
      </p>
    </div>
  );
}
