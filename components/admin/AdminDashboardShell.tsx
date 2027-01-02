"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { AccountBrand } from "@/components/admin/AccountMark";
import { AdminAuthVisibilityKeepAlive } from "@/components/admin/AdminAuthVisibilityKeepAlive";
import { AdminMobileBottomNav } from "@/components/admin/AdminMobileBottomNav";
import { AdminOrderNotificationsProvider } from "@/components/admin/AdminOrderNotificationsProvider";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminTopBar } from "@/components/admin/AdminTopBar";
import { CashRegisterMorningGateModal } from "@/components/admin/CashRegisterMorningGateModal";
import { InstallAppPrompt } from "@/components/admin/InstallAppPrompt";
import type { AdminCreateAction } from "@/lib/admin-create-actions";
import type { BranchContext } from "@/lib/branch-context";
import { pathAllowedDuringCashGate } from "@/lib/cash-register-gate";
import { isAdminPathInMaintenance } from "@/lib/admin-nav-maintenance";
import {
  storefrontPathForBranch,
  storefrontUrlForBranch,
  storefrontUrlLabel,
} from "@/lib/storefront-branch-url";
import {
  clearStoreCheckoutNavigation,
  removeStoreCheckoutBootOverlay,
} from "@/lib/store-checkout-nav";

export function AdminDashboardShell({
  children,
  allowedNavHrefs,
  lockedNavHrefs = [],
  notifyNewOrders = false,
  notifyLowStock = false,
  createActions,
  cashGate = null,
  sessionUser,
  actingAccount = null,
  accountBrand,
  branchContext,
  storefrontOrigin,
}: {
  children: React.ReactNode;
  /** Hrefs del menú lateral permitidos para esta sesión (incluye `/admin/cuenta` y `/`). */
  allowedNavHrefs: string[];
  /** Módulos apagados que igual se listan para adquirirlos. */
  lockedNavHrefs?: string[];
  notifyNewOrders?: boolean;
  notifyLowStock?: boolean;
  createActions: AdminCreateAction[];
  cashGate?: {
    mustOpen: boolean;
    businessDayLabel: string;
    displayName: string | null;
    suggestedOpeningFloatCents?: number;
  } | null;
  /** Usuario autenticado para el menú superior. */
  sessionUser: {
    displayName: string;
    email: string;
    avatar: React.ReactNode;
    isPlatformOperator?: boolean;
  };
  actingAccount?: {
    holderName: string;
    storeName: string;
  } | null;
  accountBrand: AccountBrand;
  branchContext: BranchContext;
  /** Origen público de la tienda (`https://www.aleyashop.net`). */
  storefrontOrigin: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const mustOpen = Boolean(cashGate?.mustOpen);

  // Overlay de checkout de la tienda no debe tapar el admin (iPad / Safari).
  useEffect(() => {
    clearStoreCheckoutNavigation();
    removeStoreCheckoutBootOverlay();
  }, []);

  useEffect(() => {
    if (!mustOpen) return;
    if (pathAllowedDuringCashGate(pathname)) return;
    router.replace("/admin/caja");
  }, [mustOpen, pathname, router]);

  useEffect(() => {
    if (!isAdminPathInMaintenance(pathname)) return;
    router.replace("/admin");
  }, [pathname, router]);

  return (
    <AdminOrderNotificationsProvider
      ordersEnabled={notifyNewOrders && !mustOpen}
      stockEnabled={notifyLowStock && !mustOpen}
      branchId={branchContext.active.id}
    >
      <AdminAuthVisibilityKeepAlive />
      <div className="isolate flex min-h-dvh max-w-full items-stretch antialiased">
        <AdminSidebar
          allowedNavHrefs={allowedNavHrefs}
          lockedNavHrefs={lockedNavHrefs}
          account={accountBrand}
          branchContext={branchContext}
          storefrontOrigin={storefrontOrigin}
        />

        <div className="relative z-10 flex min-h-dvh min-w-0 max-w-full flex-1 flex-col overflow-x-clip overflow-y-visible bg-white dark:bg-zinc-950 lg:ml-64 print:ml-0 print:bg-white">
          <AdminTopBar
            displayName={sessionUser.displayName}
            email={sessionUser.email}
            avatar={sessionUser.avatar}
            isPlatformOperator={sessionUser.isPlatformOperator}
            actingAccount={actingAccount}
            accountBrand={accountBrand}
            branchContext={branchContext}
            showNotifications={(notifyNewOrders || notifyLowStock) && !mustOpen}
            createActions={createActions}
          />
          <main className="relative z-0 min-h-0 min-w-0 max-w-full flex-1 overflow-x-clip overflow-y-visible p-4 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] md:p-6 lg:px-10 lg:pb-6 print:bg-white print:p-8 print:pb-8">
            {children}
          </main>
        </div>

        <AdminMobileBottomNav
          allowedNavHrefs={allowedNavHrefs}
          lockedNavHrefs={lockedNavHrefs}
          storeHref={storefrontPathForBranch(branchContext.active)}
          storeLabel={storefrontUrlLabel(
            storefrontUrlForBranch(storefrontOrigin, branchContext.active),
          )}
        />

        <InstallAppPrompt quiet={mustOpen} />

        {mustOpen && cashGate ? (
          <CashRegisterMorningGateModal
            businessDayLabel={cashGate.businessDayLabel}
            displayName={cashGate.displayName}
            suggestedOpeningFloatCents={cashGate.suggestedOpeningFloatCents ?? 0}
          />
        ) : null}
      </div>
    </AdminOrderNotificationsProvider>
  );
}
