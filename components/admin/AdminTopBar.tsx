"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AccountMark, type AccountBrand } from "@/components/admin/AccountMark";
import { AdminCreateMenu } from "@/components/admin/AdminCreateMenu";
import { AdminGlobalSearch } from "@/components/admin/AdminGlobalSearch";
import { AdminNotificationBell } from "@/components/admin/AdminNotificationBell";
import { AdminThemeToggle } from "@/components/admin/AdminThemeToggle";
import { AdminUserMenu } from "@/components/admin/AdminUserMenu";
import { BranchSwitcher } from "@/components/admin/BranchSwitcher";
import { LeaveAccountButton } from "@/components/admin/LeaveAccountButton";
import type { AdminCreateAction } from "@/lib/admin-create-actions";
import type { BranchContext } from "@/lib/branch-context";

/** Pantallas con su propio botón principal: ahí no va "Crear". */
const HAS_OWN_PRIMARY =
  /^\/admin\/(ventas\/nueva|.*\/(new|nuevo|edit|stock|transfer|nueva-(factura|orden|deuda)))\/?$/;

type AdminTopBarProps = {
  displayName: string;
  email: string;
  avatar: ReactNode;
  isPlatformOperator?: boolean;
  actingAccount?: {
    holderName: string;
    storeName: string;
  } | null;
  accountBrand: AccountBrand;
  branchContext: BranchContext;
  showNotifications?: boolean;
  /** Lo que esta sesión puede crear desde la barra. */
  createActions: AdminCreateAction[];
};

export function AdminTopBar({
  displayName,
  email,
  avatar,
  isPlatformOperator = false,
  actingAccount = null,
  accountBrand,
  branchContext,
  showNotifications = false,
  createActions,
}: AdminTopBarProps) {
  const pathname = usePathname();
  return (
    // El `before` tapa la franja de la hora: en la app instalada en iPad la página se
    // alcanzaba a ver por detrás al bajar.
    <header className="sticky top-0 z-50 w-full min-w-0 max-w-full overflow-visible border-b border-zinc-200 bg-white before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-24 before:bg-white print:hidden dark:border-zinc-800 dark:bg-zinc-950 dark:before:bg-zinc-950">
      {actingAccount ? (
        <div className="flex min-h-9 items-center justify-between gap-2 bg-[var(--admin-coral-mist)] px-4 py-1 text-body text-zinc-900 md:px-6 lg:px-10 dark:bg-zinc-900 dark:text-zinc-100">
          <p className="min-w-0 truncate">
            <span className="font-medium">Cuenta de {actingAccount.holderName}</span>
            <span className="text-zinc-500 dark:text-zinc-400"> · {actingAccount.storeName}</span>
          </p>
          <LeaveAccountButton className="-mr-2 min-h-8 shrink-0 rounded-lg px-2 font-medium text-[var(--admin-coral-hover)] underline-offset-2 hover:underline disabled:opacity-60 dark:text-[#b79cf6]">
            Cambiar
          </LeaveAccountButton>
        </div>
      ) : null}
      <div className="flex min-w-0 max-w-full flex-wrap items-center gap-x-1 px-4 md:px-6 lg:h-16 lg:flex-nowrap lg:gap-x-3 lg:px-10">
        <Link
          href="/admin"
          prefetch
          className="flex h-14 shrink-0 items-center rounded-lg outline-none transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-[var(--admin-coral)]/50 lg:hidden"
          title={accountBrand.name}
        >
          <AccountMark account={accountBrand} className="h-9 w-20" />
        </Link>
        <BranchSwitcher
          active={branchContext.active}
          branches={branchContext.available}
          className="ml-3 mr-auto text-zinc-500 sm:ml-auto sm:mr-0 lg:hidden dark:text-zinc-400"
        />

        <div className="flex shrink-0 items-center lg:order-2 lg:gap-1">
          <AdminThemeToggle className="max-sm:hidden" />
          {showNotifications ? <AdminNotificationBell /> : null}
          <AdminUserMenu
            displayName={displayName}
            email={email}
            avatar={avatar}
            isPlatformOperator={isPlatformOperator}
          />
        </div>

        {/* En celular, el buscador y el botón bajan a una segunda fila. */}
        <div className="h-0 basis-full lg:hidden" aria-hidden />

        <div className="min-w-0 flex-1 basis-0 pb-2 lg:order-1 lg:pb-0">
          <AdminGlobalSearch />
        </div>
        {HAS_OWN_PRIMARY.test(pathname) ? null : (
          <AdminCreateMenu
            actions={createActions}
            className="mb-2 ml-2 lg:order-3 lg:mb-0 lg:ml-0"
          />
        )}
      </div>
    </header>
  );
}
