"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import { AccountMark, type AccountBrand } from "@/components/admin/AccountMark";
import {
  adminNavItemActive,
  filterAdminNavSections,
} from "@/components/admin/admin-nav-config";
import { BranchSwitcher } from "@/components/admin/BranchSwitcher";
import { BereaLogo } from "@/components/brand/BereaLogo";
import { WhatsAppIcon } from "@/components/brand/WhatsAppIcon";
import { adminSupportWhatsAppHref } from "@/lib/brand";
import type { BranchContext } from "@/lib/branch-context";
import {
  storefrontPathForBranch,
  storefrontUrlForBranch,
  storefrontUrlLabel,
} from "@/lib/storefront-branch-url";

const STOREFRONT_HREF = "/";

const asideClass =
  "fixed inset-y-0 left-0 hidden w-64 shrink-0 flex-col border-r border-zinc-200 bg-[var(--admin-sidebar-bg)] print:hidden lg:flex dark:border-zinc-800";
const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-coral)]/50";

function SidebarHeader({
  account,
  children,
}: {
  account: AccountBrand;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 px-7 pb-4 pt-6">
      <Link
        href="/admin"
        prefetch
        title={account.name}
        className={`inline-flex rounded-lg transition-opacity hover:opacity-80 ${focusRing}`}
      >
        <AccountMark account={account} />
      </Link>
      {children}
    </div>
  );
}

function SidebarBranch({
  branchContext,
  showStorefront,
  storefrontOrigin,
}: {
  branchContext: BranchContext;
  showStorefront: boolean;
  storefrontOrigin: string;
}) {
  const storeLabel = storefrontUrlLabel(
    storefrontUrlForBranch(storefrontOrigin, branchContext.active),
  );

  return (
    <div className="w-full min-w-0 text-center text-zinc-500 dark:text-zinc-400">
      <BranchSwitcher
        active={branchContext.active}
        branches={branchContext.available}
      />
      {showStorefront ? (
        <Link
          href={storefrontPathForBranch(branchContext.active)}
          prefetch
          title={`Ver tienda · ${storeLabel}`}
          className={`mt-0.5 flex min-w-0 items-center justify-center gap-1.5 rounded text-[13px] transition hover:text-zinc-900 dark:hover:text-zinc-100 ${focusRing}`}
        >
          <span className="truncate">{storeLabel}</span>
          <ExternalLink className="size-3 shrink-0" strokeWidth={1.8} aria-hidden />
        </Link>
      ) : null}
    </div>
  );
}

function SidebarFooter() {
  const linkClass = `flex min-h-[26px] items-center rounded text-[13px] transition-colors hover:text-zinc-900 dark:hover:text-zinc-100 ${focusRing}`;
  return (
    <div className="mt-auto flex shrink-0 flex-col items-center px-7 pb-6 pt-4 text-zinc-700 dark:text-zinc-400">
      <a
        href="https://bereahouse.com"
        target="_blank"
        rel="noopener noreferrer"
        className={`${linkClass} font-semibold`}
      >
        <span className="flex items-baseline gap-1.5">
          Powered by
          <BereaLogo accent animated className="relative top-[0.5px] h-[11.5px]" />
        </span>
      </a>
      <a
        href={adminSupportWhatsAppHref}
        target="_blank"
        rel="noopener noreferrer"
        className={`${linkClass} gap-2`}
      >
        <WhatsAppIcon className="size-4 shrink-0" />
        ¿Necesitas ayuda?
      </a>
    </div>
  );
}

function SidebarNavLink({
  href,
  locked,
  pitch,
  current,
  className,
  children,
}: {
  href: string;
  locked?: boolean;
  pitch?: string;
  current?: boolean;
  className: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      prefetch
      title={locked ? pitch : undefined}
      aria-current={current ? "page" : undefined}
      className={`group/nav relative flex items-center rounded-lg transition-colors ${focusRing} ${className}`}
    >
      {children}
      {locked ? (
        <span className="ml-auto rounded-full border border-zinc-300 px-2 py-0.5 text-[11px] text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
          Adquirir
        </span>
      ) : null}
      {locked && pitch ? (
        <span
          role="tooltip"
          className="pointer-events-none absolute left-full top-1/2 z-[60] ml-2 hidden w-56 -translate-y-1/2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-left text-[13px] font-normal leading-snug text-zinc-700 shadow-lg shadow-zinc-950/10 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 group-hover/nav:block"
        >
          {pitch}
          <span className="mt-1 block font-medium text-zinc-900 dark:text-zinc-100">
            Entra para ver cómo funciona y pedirlo por WhatsApp.
          </span>
        </span>
      ) : null}
    </Link>
  );
}

function AdminSidebarInner({
  allowedNavHrefs,
  lockedNavHrefs = [],
  account,
  branchContext,
  storefrontOrigin,
}: {
  allowedNavHrefs: string[];
  lockedNavHrefs?: string[];
  account: AccountBrand;
  branchContext: BranchContext;
  storefrontOrigin: string;
}) {
  const pathname = usePathname();
  const allowed = new Set(allowedNavHrefs);
  const navSectionsFiltered = filterAdminNavSections(allowedNavHrefs, lockedNavHrefs);

  const selectedClass =
    "bg-[var(--admin-coral-mist)] font-medium text-zinc-900 dark:bg-white/[0.08] dark:text-white";
  const idleClass =
    "text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-white/[0.05] dark:hover:text-white";

  return (
    <aside className={`${asideClass} z-[50]`}>
      <SidebarHeader account={account}>
        <SidebarBranch
          branchContext={branchContext}
          showStorefront={allowed.has(STOREFRONT_HREF)}
          storefrontOrigin={storefrontOrigin}
        />
      </SidebarHeader>
      <nav
        id="admin-sidebar-nav"
        aria-label="Módulos"
        className="admin-sidebar-nav-scroll flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-2"
      >
        {navSectionsFiltered.map((section) => (
          <ul key={section.title} aria-label={section.title} className="space-y-0.5">
            {section.items.map((item) => {
              const active = adminNavItemActive(pathname, item.href, item);
              const children = item.children ?? [];
              const selected = active && children.length === 0;
              return (
                <li key={`${section.title}-${item.label}`}>
                  <SidebarNavLink
                    href={item.href}
                    locked={item.locked}
                    pitch={item.lockedPitch}
                    current={selected}
                    className={`min-h-[42px] gap-3 px-3 text-[15px] ${selected ? selectedClass : idleClass}`}
                  >
                    <span
                      className={
                        active
                          ? "text-[var(--admin-coral)] dark:text-[var(--admin-coral-soft)]"
                          : "text-zinc-500 dark:text-zinc-400"
                      }
                    >
                      {item.icon}
                    </span>
                    <span
                      className={
                        active ? "font-medium text-zinc-900 dark:text-white" : undefined
                      }
                    >
                      {item.label}
                    </span>
                  </SidebarNavLink>
                  {children.length > 0 ? (
                    <ul className="mt-0.5 space-y-0.5 pl-[30px]">
                      {children.map((child) => {
                        const childActive = adminNavItemActive(pathname, child.href);
                        return (
                          <li key={child.href}>
                            <SidebarNavLink
                              href={child.href}
                              locked={child.locked}
                              pitch={child.lockedPitch}
                              current={childActive}
                              className={`min-h-9 gap-2 px-3 text-sm ${childActive ? selectedClass : idleClass}`}
                            >
                              {child.label}
                            </SidebarNavLink>
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ))}
      </nav>
      <SidebarFooter />
    </aside>
  );
}

function AdminSidebarFallback({ account }: { account: AccountBrand }) {
  return (
    <aside className={`${asideClass} z-[45]`}>
      <SidebarHeader account={account}>
        <span className="h-4 w-24 rounded bg-zinc-100 dark:bg-zinc-800" />
      </SidebarHeader>
      <div className="flex-1" aria-busy aria-label="Cargando menú" />
    </aside>
  );
}

export function AdminSidebar({
  allowedNavHrefs,
  lockedNavHrefs = [],
  account,
  branchContext,
  storefrontOrigin,
}: {
  allowedNavHrefs: string[];
  lockedNavHrefs?: string[];
  account: AccountBrand;
  branchContext: BranchContext;
  storefrontOrigin: string;
}) {
  return (
    <Suspense fallback={<AdminSidebarFallback account={account} />}>
      <AdminSidebarInner
        allowedNavHrefs={allowedNavHrefs}
        lockedNavHrefs={lockedNavHrefs}
        account={account}
        branchContext={branchContext}
        storefrontOrigin={storefrontOrigin}
      />
    </Suspense>
  );
}
