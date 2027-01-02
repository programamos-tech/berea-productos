"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { Ellipsis, ExternalLink } from "lucide-react";
import {
  adminNavItemActive,
  filterAdminNavSections,
  flattenAdminNavItems,
} from "@/components/admin/admin-nav-config";

/** Pestañas fijas; si al rol le falta alguna, entra la siguiente de su menú. */
const PREFERRED_TABS = ["Reportes", "Caja", "Ventas", "Inventario"];

const tabClass =
  "flex min-h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-lg text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--admin-coral)]/50 [&_svg]:size-[21px]";
const tabOn =
  "text-[var(--admin-coral-hover)] dark:text-[var(--admin-coral-soft)]";
const tabOff = "text-zinc-500 dark:text-zinc-400";

export function AdminMobileBottomNav({
  allowedNavHrefs,
  lockedNavHrefs = [],
  storeHref,
  storeLabel,
}: {
  allowedNavHrefs: string[];
  lockedNavHrefs?: string[];
  storeHref: string;
  storeLabel: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const items = flattenAdminNavItems(
    filterAdminNavSections(allowedNavHrefs, lockedNavHrefs),
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (items.length === 0) return null;

  const preferred = items.filter(
    (item) => !item.locked && PREFERRED_TABS.includes(item.label),
  );
  const fillers = items.filter((item) => !preferred.includes(item));
  const tabSet = new Set([...preferred, ...fillers].slice(0, 4));
  const tabs = items.filter((item) => tabSet.has(item));
  const rest = items.filter((item) => !tabSet.has(item));
  const restActive = rest.some((item) =>
    adminNavItemActive(pathname, item.href, item),
  );

  return (
    <div className="print:hidden lg:hidden">
      {open ? (
        <>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Cerrar menú"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[49] cursor-default bg-zinc-950/30"
          />
          <div
            id={panelId}
            className="admin-panel-scroll fixed inset-x-0 bottom-[calc(3.8125rem+max(0.5rem,env(safe-area-inset-bottom,0px)-0.75rem))] z-[50] max-h-[70dvh] overflow-y-auto rounded-t-2xl border-t border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-950"
          >
            <ul aria-label="Más opciones">
              {rest.map((item) => {
                const active = adminNavItemActive(pathname, item.href, item);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      prefetch
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={`flex min-h-12 items-center gap-3 rounded-lg px-3 text-base ${
                        active
                          ? "bg-[var(--admin-coral-mist)] font-medium text-zinc-900 dark:bg-white/[0.08] dark:text-white"
                          : "text-zinc-700 dark:text-zinc-300"
                      }`}
                    >
                      <span className={active ? tabOn : tabOff}>{item.icon}</span>
                      {item.label}
                      {item.locked ? (
                        <span className="ml-auto rounded-full border border-zinc-300 px-2 py-0.5 text-xs font-normal text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
                          Adquirir
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
              <li>
                <Link
                  href={storeHref}
                  prefetch
                  onClick={() => setOpen(false)}
                  className="flex min-h-12 min-w-0 items-center gap-3 rounded-lg px-3 text-base text-zinc-700 dark:text-zinc-300"
                >
                  <ExternalLink
                    className={`size-[18px] shrink-0 ${tabOff}`}
                    strokeWidth={1.6}
                    aria-hidden
                  />
                  Ver tienda
                  <span className="ml-auto min-w-0 truncate text-sm text-zinc-500 dark:text-zinc-400">
                    {storeLabel}
                  </span>
                </Link>
              </li>
            </ul>
          </div>
        </>
      ) : null}
      <nav
        className="fixed inset-x-0 bottom-0 z-[50] border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950"
        aria-label="Navegación principal"
      >
        <div className="flex gap-0.5 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom,0px)-0.75rem)]">
          {tabs.map((item) => {
            const active = adminNavItemActive(pathname, item.href, item);
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch
                onClick={() => setOpen(false)}
                title={item.locked ? item.lockedPitch : undefined}
                aria-current={active ? "page" : undefined}
                className={`${tabClass} ${active && !open ? tabOn : tabOff}`}
              >
                {item.icon}
                <span className="max-w-full truncate">
                  {item.locked ? `${item.label} ·` : item.label}
                </span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setOpen((current) => !current)}
            aria-expanded={open}
            aria-controls={panelId}
            className={`${tabClass} ${open || restActive ? tabOn : tabOff}`}
          >
            <Ellipsis strokeWidth={1.6} aria-hidden />
            Más
          </button>
        </div>
      </nav>
    </div>
  );
}
