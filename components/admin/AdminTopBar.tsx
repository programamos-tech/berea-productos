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
    <header className="sticky top-0 z-50 w-full min-w-0 max-w-full overflow-visible border-b border-zinc-200 bg-white print:hidden dark:border-zinc-800 dark:bg-zinc-950">
      {actingAccount ? (
        <div className="flex min-h-9 items-center justify-between gap-2 border-b border-zinc-800 bg-zinc-900 px-3 py-1.5 text-body text-zinc-100 sm:px-6">
          <p className="min-w-0 truncate">
            <span className="font-medium">Cuenta de {actingAccount.holderName}</span>
            <span className="text-zinc-400"> · {actingAccount.storeName}</span>
          </p>
          <LeaveAccountButton className="shrink-0 rounded-lg px-2 py-0.5 font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-white disabled:opacity-60">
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
          align="right"
          className="ml-auto text-zinc-500 lg:hidden dark:text-zinc-400"
        />

        <div className="flex shrink-0 items-center lg:order-2 lg:gap-1">
          <AdminThemeToggle />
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
