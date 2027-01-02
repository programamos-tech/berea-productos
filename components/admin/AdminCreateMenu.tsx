"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { adminNavIcon } from "@/components/admin/admin-nav-config";
import type { AdminCreateAction } from "@/lib/admin-create-actions";

const buttonClass =
  "flex h-11 items-center gap-2 rounded-lg bg-[var(--admin-coral)] px-4 text-body font-medium text-white outline-none transition-colors hover:bg-[var(--admin-coral-hover)] focus-visible:ring-2 focus-visible:ring-[var(--admin-coral)]/50 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950";

/** Botón principal de la barra: abre la lista de lo que el rol puede crear. */
export function AdminCreateMenu({
  actions,
  className = "",
}: {
  actions: AdminCreateAction[];
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (actions.length === 0) return null;

  // Con una sola opción, un menú sería un toque de más.
  if (actions.length === 1) {
    const only = actions[0]!;
    return (
      <div className={`shrink-0 ${className}`}>
        <Link href={only.href} className={buttonClass}>
          {only.soloLabel}
        </Link>
      </div>
    );
  }

  return (
    <div
      ref={wrapRef}
      className={`relative shrink-0 ${className}`}
      onBlur={(e) => {
        // Al salir con Tab, el menú no se queda abierto tapando la página.
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) {
          setOpen(false);
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label="Crear"
        className={`${buttonClass} max-sm:w-11 max-sm:justify-center max-sm:!px-0`}
      >
        <Plus className="size-5 sm:size-4" strokeWidth={1.75} aria-hidden />
        <span className="max-sm:hidden">Crear</span>
        <ChevronDown
          className={`size-4 max-sm:hidden transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
          strokeWidth={1.75}
          aria-hidden
        />
      </button>

      {open ? (
        <div
          id={panelId}
          className="absolute right-0 top-full z-[100] mt-2 max-h-[calc(100dvh-14rem)] w-60 overflow-y-auto rounded-lg border border-zinc-200 bg-white p-1.5 shadow-lg shadow-zinc-950/10 lg:max-h-[calc(100dvh-8rem)] dark:border-zinc-700 dark:bg-zinc-900 dark:shadow-black/40"
        >
          <ul aria-label="Crear">
            {actions.map((action) => (
              <li key={action.href}>
                <Link
                  href={action.href}
                  onClick={() => setOpen(false)}
                  className="flex h-11 items-center gap-3 rounded-lg px-3 text-body text-zinc-900 outline-none transition-colors hover:bg-[var(--admin-coral-mist)] focus-visible:bg-[var(--admin-coral-mist)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--admin-coral)]/50 dark:text-zinc-100 dark:hover:bg-white/[0.08] dark:focus-visible:bg-white/[0.08]"
                >
                  <span className="text-zinc-500 dark:text-zinc-400">
                    {adminNavIcon(action.navHref)}
                  </span>
                  {action.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
