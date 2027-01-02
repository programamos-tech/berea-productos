"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AccountMark, type AccountBrand } from "@/components/admin/AccountMark";
import { AdminGlobalSearch } from "@/components/admin/AdminGlobalSearch";
import { AdminNotificationBell } from "@/components/admin/AdminNotificationBell";
import { AdminThemeToggle } from "@/components/admin/AdminThemeToggle";
import { AdminUserMenu } from "@/components/admin/AdminUserMenu";
import { BranchSwitcher } from "@/components/admin/BranchSwitcher";
import { LeaveAccountButton } from "@/components/admin/LeaveAccountButton";
import type { BranchContext } from "@/lib/branch-context";

const NEW_INVOICE_HREF = "/admin/ventas/nueva";

/** Pantallas con su propio botón principal: ahí no se repite "Nueva factura". */
const HAS_OWN_PRIMARY =
  /^\/admin\/(ventas\/nueva|.*\/(new|nuevo|edit|stock|transfer|nueva-(factura|orden|deuda)))\/?$/;

type AdminTopBarProps = {
  displayName: string;
  email: string;
  isPlatformOperator?: boolean;
  actingAccount?: {
    holderName: string;
    storeName: string;
  } | null;
  accountBrand: AccountBrand;
  branchContext: BranchContext;
  showNotifications?: boolean;
};

export function AdminTopBar({
  displayName,
  email,
  isPlatformOperator = false,
  actingAccount = null,
  accountBrand,
  branchContext,
  showNotifications = false,
}: AdminTopBarProps) {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-50 w-full min-w-0 max-w-full overflow-visible border-b border-zinc-200 bg-white print:hidden dark:border-zinc-800 dark:bg-zinc-950">
      {actingAccount ? (
        <div className="flex min-h-9 items-center justify-between gap-2 border-b border-zinc-800 bg-zinc-900 px-3 py-1.5 text-[12px] text-zinc-100 sm:px-6">
          <p className="min-w-0 truncate">
            <span className="font-semibold">Cuenta de {actingAccount.holderName}</span>
            <span className="text-zinc-400"> · {actingAccount.storeName}</span>
          </p>
          <LeaveAccountButton className="shrink-0 rounded-md px-2 py-0.5 font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-white disabled:opacity-60">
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
            isPlatformOperator={isPlatformOperator}
          />
        </div>

        {/* En celular, el buscador y el botón bajan a una segunda fila. */}
        <div className="h-0 basis-full lg:hidden" aria-hidden />

        <div className="min-w-0 flex-1 basis-0 pb-2 lg:order-1 lg:pb-0">
          <AdminGlobalSearch />
        </div>
        {HAS_OWN_PRIMARY.test(pathname) ? null : (
          <Link
            href={NEW_INVOICE_HREF}
            className="mb-2 ml-2 flex h-11 shrink-0 items-center rounded-lg bg-[var(--admin-coral)] px-4 text-[15px] font-medium text-white outline-none transition-colors hover:bg-[var(--admin-coral-hover)] focus-visible:ring-2 focus-visible:ring-[var(--admin-coral)]/50 focus-visible:ring-offset-2 lg:order-3 lg:mb-0 lg:ml-0 dark:focus-visible:ring-offset-zinc-950"
          >
            Nueva factura
          </Link>
        )}
      </div>
    </header>
  );
}
