"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Blocks, History, LifeBuoy, Store, Users, Wallet } from "lucide-react";
import { AdminThemeToggle } from "@/components/admin/AdminThemeToggle";
import { AdminUserMenu } from "@/components/admin/AdminUserMenu";
import { InstallAppPrompt } from "@/components/admin/InstallAppPrompt";
import { BereaLogo } from "@/components/brand/BereaLogo";

const NAV = [
  { href: "/admin/cuentas", label: "Cuentas", icon: Store },
  { href: "/admin/cuentas/pagos", label: "Pagos", icon: Wallet },
  { href: "/admin/cuentas/soportes", label: "Soportes", icon: LifeBuoy },
  { href: "/admin/cuentas/usuarios", label: "Usuarios", icon: Users },
  { href: "/admin/cuentas/modulos", label: "Módulos", icon: Blocks },
  { href: "/admin/cuentas/historial", label: "Historial", icon: History },
] as const;

const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-coral)]/50";

/** Backoffice de Berea: las cuentas, sus pagos y sus soportes. */
export function OperatorBackofficeShell({
  displayName,
  email,
  avatar,
  counts,
  children,
}: {
  displayName: string;
  email: string;
  avatar: React.ReactNode;
  /** Pagos vencidos o por confirmar y soportes sin resolver, al lado de su sección. */
  counts: { payments: number; tickets: number };
  children: React.ReactNode;
}) {
  const pathname = usePathname() || "/admin/cuentas";
  const current =
    NAV.slice(1).find((item) => pathname.startsWith(item.href))?.href ?? NAV[0].href;

  const pending: Record<string, { count: number; label: string }> = {
    "/admin/cuentas/pagos": { count: counts.payments, label: "por atender" },
    "/admin/cuentas/soportes": { count: counts.tickets, label: "sin resolver" },
  };

  return (
    <div className="isolate flex min-h-dvh max-w-full items-stretch antialiased">
      <aside className="fixed inset-y-0 left-0 z-[50] hidden w-64 shrink-0 flex-col border-r border-zinc-200 bg-[var(--admin-sidebar-bg)] print:hidden lg:flex dark:border-zinc-800">
        <Link
          href="/admin/cuentas"
          aria-label="Berea Backoffice"
          className="flex flex-col items-center gap-2 bg-[var(--admin-coral)] px-7 py-6 text-white outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
        >
          <BereaLogo animated className="h-7" />
          <span className="text-caption">Backoffice</span>
        </Link>
        <nav aria-label="Backoffice" className="flex-1 overflow-y-auto px-4 py-4">
          <ul className="space-y-0.5">
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = href === current;
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-[42px] items-center gap-3 rounded-lg px-3 text-body transition-colors ${focusRing} ${
                      active
                        ? "bg-[var(--admin-coral-mist)] font-medium text-zinc-900 dark:bg-white/[0.08] dark:text-white"
                        : "text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-white/[0.05] dark:hover:text-white"
                    }`}
                  >
                    <Icon
                      className={`size-[18px] ${
                        active
                          ? "text-[var(--admin-coral)] dark:text-[var(--admin-coral-soft)]"
                          : "text-zinc-500 dark:text-zinc-400"
                      }`}
                      strokeWidth={1.6}
                      aria-hidden
                    />
                    {label}
                    {pending[href]?.count ? (
                      <span className="ml-auto min-w-6 rounded-full bg-[var(--admin-coral)] px-1.5 py-0.5 text-center text-xs font-medium tabular-nums text-white">
                        {pending[href].count}
                        <span className="sr-only"> {pending[href].label}</span>
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>

      <div className="relative z-10 flex min-h-dvh min-w-0 max-w-full flex-1 flex-col overflow-x-clip bg-white lg:ml-64 dark:bg-zinc-950">
        <header className="sticky top-0 z-50 border-b border-zinc-200 bg-white before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-24 before:bg-white print:hidden dark:border-zinc-800 dark:bg-zinc-950 dark:before:bg-zinc-950">
          <div className="flex h-14 items-center gap-1 px-4 md:px-6 lg:h-16 lg:px-10">
            <Link href="/admin/cuentas" aria-label="Berea Backoffice" className={`mr-auto inline-flex h-10 items-center gap-2.5 rounded-lg bg-[var(--admin-coral)] px-3 text-white lg:invisible ${focusRing}`}>
              <BereaLogo className="h-[18px]" />
              <span className="text-caption">Backoffice</span>
            </Link>
            <AdminThemeToggle />
            <AdminUserMenu
              displayName={displayName}
              email={email}
              avatar={avatar}
              isPlatformOperator
              inBackoffice
            />
          </div>
        </header>
        <main className="relative z-0 min-w-0 flex-1 p-4 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] md:p-6 lg:px-10 lg:pb-10">
          {children}
        </main>
      </div>

      <nav
        aria-label="Backoffice"
        className="fixed inset-x-0 bottom-0 z-[50] border-t border-zinc-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden dark:border-zinc-800 dark:bg-zinc-950"
      >
        <div className="flex gap-0.5 p-2">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={href === current ? "page" : undefined}
              className={`flex min-h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-lg text-[11px] ${focusRing} ${
                href === current
                  ? "text-[var(--admin-coral-hover)] dark:text-[var(--admin-coral-soft)]"
                  : "text-zinc-500 dark:text-zinc-400"
              }`}
            >
              <span className="relative">
                <Icon className="size-[21px]" strokeWidth={1.6} aria-hidden />
                {pending[href]?.count ? (
                  <span className="absolute -right-1.5 -top-1 size-2 rounded-full bg-[var(--admin-coral)]">
                    <span className="sr-only">
                      {pending[href].count} {pending[href].label}
                    </span>
                  </span>
                ) : null}
              </span>
              {label}
            </Link>
          ))}
        </div>
      </nav>
      <InstallAppPrompt />
    </div>
  );
}
