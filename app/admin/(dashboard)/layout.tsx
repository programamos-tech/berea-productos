import { AccountPaymentNotice } from "@/components/admin/AccountPaymentNotice";
import { AdminSessionAvatar } from "@/components/admin/AdminSessionAvatar";
import { AdminDashboardShell } from "@/components/admin/AdminDashboardShell";
import {
  adminNavAllowedHrefList,
  adminNavLockedHrefList,
} from "@/lib/admin-nav-allowed";
import { adminCreateActions } from "@/lib/admin-create-actions";
import { prettyReportDayLabel } from "@/lib/admin-report-range";
import {
  fetchCashSessionForBusinessDay,
  fetchSuggestedOpeningFloatCents,
  todayBusinessDayYmd,
} from "@/lib/cash-register";
import {
  navHrefsForCashGate,
  staffMustOpenCashRegister,
} from "@/lib/cash-register-gate";
import { jobRoleSkipsCashRegister } from "@/lib/admin-permissions";
import { loadAdminPermissions } from "@/lib/load-admin-permissions";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { canOnboardTenants } from "@/lib/tenant-onboarding-auth";
import { requestStorefrontOrigin } from "@/lib/request-storefront-origin";
import { redirect } from "next/navigation";
import { Suspense } from "react";

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const perm = await loadAdminPermissions();
  if (!perm) redirect("/admin/login");
  if (perm.isPlatformOperator && !perm.actingAccount) {
    redirect("/admin/cuentas");
  }
  if (!perm.branchContext) {
    redirect(perm.isPlatformOperator ? "/admin/cuentas" : "/admin/login");
  }

  const needsCashCheck =
    !jobRoleSkipsCashRegister(perm.jobRole) &&
    Boolean(perm.permissions.caja_gestionar);

  const [showOnboarding, todaySession] = await Promise.all([
    canOnboardTenants(),
    needsCashCheck
      ? createSupabaseServerClient().then((supabase) =>
          fetchCashSessionForBusinessDay(supabase, todayBusinessDayYmd()),
        )
      : Promise.resolve(null),
  ]);

  let allowedNavHrefs = adminNavAllowedHrefList(perm.permissions, {
    jobRole: perm.jobRole,
    canOnboard: showOnboarding,
    disabledModules: perm.disabledModules,
  });
  let lockedNavHrefs = adminNavLockedHrefList(perm.rolePermissions, {
    jobRole: perm.jobRole,
    disabledModules: perm.disabledModules,
  });
  let cashGate: {
    mustOpen: boolean;
    businessDayLabel: string;
    displayName: string | null;
    suggestedOpeningFloatCents: number;
  } | null = null;

  const mustOpen = staffMustOpenCashRegister({
    jobRole: perm.jobRole,
    permissions: perm.permissions,
    todaySession,
  });

  if (mustOpen) {
    allowedNavHrefs = navHrefsForCashGate(allowedNavHrefs);
    lockedNavHrefs = [];
    const supabase = await createSupabaseServerClient();
    const today = todayBusinessDayYmd();
    const [{ data: profile }, suggestedOpeningFloatCents] = await Promise.all([
      supabase
        .from("profiles")
        .select("display_name")
        .eq("id", perm.userId)
        .maybeSingle(),
      fetchSuggestedOpeningFloatCents(supabase),
    ]);
    cashGate = {
      mustOpen: true,
      businessDayLabel: prettyReportDayLabel(today),
      displayName:
        profile?.display_name != null
          ? String(profile.display_name)
          : null,
      suggestedOpeningFloatCents,
    };
  }

  return (
    <AdminDashboardShell
      allowedNavHrefs={allowedNavHrefs}
      lockedNavHrefs={lockedNavHrefs}
      notifyNewOrders={Boolean(perm.permissions.ventas_ver)}
      notifyLowStock={Boolean(perm.permissions.inventario_ver)}
      createActions={
        mustOpen
          ? []
          : adminCreateActions(
              perm.permissions,
              perm.branchContext.available.length,
            )
      }
      cashGate={cashGate}
      sessionUser={{
        displayName: perm.displayName,
        email: perm.email,
        avatar: (
          <AdminSessionAvatar displayName={perm.displayName} email={perm.email} />
        ),
        isPlatformOperator: perm.isPlatformOperator,
      }}
      actingAccount={perm.actingAccount}
      accountBrand={{
        name: perm.tenantName,
        logoSrc: perm.tenantLogoSrc,
        plateColor: perm.tenantLogoPlate,
        logoFullColor: perm.tenantLogoFullColor,
        logoOnWhite: perm.tenantLogoOnWhite,
      }}
      branchContext={perm.branchContext}
      storefrontOrigin={await requestStorefrontOrigin(perm.tenantId)}
    >
      {(perm.jobRole === "owner" || perm.jobRole === "admin") && !perm.isPlatformOperator ? (
        <Suspense fallback={null}>
          <AccountPaymentNotice />
        </Suspense>
      ) : null}
      {children}
    </AdminDashboardShell>
  );
}
