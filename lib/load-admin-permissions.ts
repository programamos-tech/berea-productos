import { redirect } from "next/navigation";
import { cache } from "react";
import { accountIsBlocked, loadAccountDebts } from "@/lib/account-billing";
import { loadBranchContext } from "@/lib/branch-server";
import type { BranchContext } from "@/lib/branch-context";
import { withTimeout } from "@/lib/async-timeout";
import {
  applyDisabledAccountModules,
  parseDisabledAccountModules,
  type AccountModuleId,
} from "@/lib/admin-account-modules";
import {
  mergePermissionsWithDefaults,
  normalizeCollaboratorJobRole,
  type CollaboratorJobRole,
  type PermissionMap,
} from "@/lib/admin-permissions";
import { resolveActingCustomerTenant } from "@/lib/platform-operator-server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  adminAccountChrome,
  type AdminAccountChrome,
} from "@/lib/tenant-brand";

/** Pantalla para quien tiene sesión pero ya no tiene acceso. */
const ADMIN_NO_ACCESS_PATH = "/admin/sin-acceso";
/** Pantalla de la cuenta bloqueada por falta de pago. */
const ADMIN_BLOCKED_PATH = "/admin/bloqueado";

const ADMIN_AUTH_TIMEOUT_MS = 12_000;

export type AdminSession = {
  userId: string;
  permissions: PermissionMap;
  /** Permisos del rol, antes de apagar módulos de la cuenta. */
  rolePermissions: PermissionMap;
  jobRole: CollaboratorJobRole;
  tenantId: string;
  tenantSlug: string;
  tenantName: string;
  tenantLogoSrc: string;
  tenantLogoPlate: string;
  tenantLogoFullColor: boolean;
  tenantLogoOnWhite: boolean;
  displayName: string;
  email: string;
  isPlatformOperator: boolean;
  /**
   * Sucursales del tenant en el que opera. Null en el picker de cuentas:
   * el tenant interno `platform` no tiene branches, y exigirlas redirige
   * /admin/cuentas → /admin/login → /admin/cuentas (ERR_TOO_MANY_REDIRECTS).
   */
  branchContext: BranchContext | null;
  actingAccount: {
    holderName: string;
    storeName: string;
  } | null;
  /** Módulos apagados en la cuenta en la que opera. */
  disabledModules: AccountModuleId[];
};

export type AdminActingSession = AdminSession & {
  branchContext: BranchContext;
};

async function loadAdminPermissionsUncached(): Promise<AdminSession | null> {
  const supabase = await createSupabaseServerClient();
  const authResult = (await withTimeout(
    supabase.auth.getUser(),
    ADMIN_AUTH_TIMEOUT_MS,
  )) as Awaited<ReturnType<typeof supabase.auth.getUser>> | null;
  const user = authResult?.data.user ?? null;
  if (!user) return null;

  const profileResult = await withTimeout(
    supabase
      .from("profiles")
      .select(
        "permissions, job_role, tenant_id, display_name, is_active, is_platform_operator, tenants!inner(slug, name, status, brand, disabled_modules)",
      )
      .eq("id", user.id)
      .maybeSingle(),
    ADMIN_AUTH_TIMEOUT_MS,
  );

  if (!profileResult || !("data" in profileResult)) {
    console.error("[admin] profiles: timeout");
    return null;
  }

  const { data: row, error: profileError } = profileResult;
  if (profileError) {
    console.error("[admin] profiles:", profileError.message);
    return null;
  }

  if (!row) return null;

  const homeTenantId = row.tenant_id as string | null;
  if (!homeTenantId) {
    console.error("[admin] profiles: missing tenant_id");
    return null;
  }

  const tenantsJoin = row.tenants as
    | {
        slug?: string;
        name?: string;
        status?: string;
        brand?: unknown;
        disabled_modules?: unknown;
      }
    | {
        slug?: string;
        name?: string;
        status?: string;
        brand?: unknown;
        disabled_modules?: unknown;
      }[]
    | null;
  const homeTenant = Array.isArray(tenantsJoin) ? tenantsJoin[0] : tenantsJoin;
  const homeSlug = homeTenant?.slug;
  const homeName = homeTenant?.name ?? "";
  if (!homeSlug) {
    console.error("[admin] profiles: missing tenant slug");
    return null;
  }

  const isPlatformOperator = row.is_platform_operator === true;
  // Usuario apagado o cuenta suspendida. La base tampoco les entrega datos.
  if (
    row.is_active === false ||
    (!isPlatformOperator && homeTenant?.status === "suspended")
  ) {
    redirect(ADMIN_NO_ACCESS_PATH);
  }
  const acting = isPlatformOperator
    ? await resolveActingCustomerTenant()
    : null;

  const tenantId = acting?.id ?? homeTenantId;
  const tenantSlug = acting?.slug ?? homeSlug;
  const chrome: AdminAccountChrome = acting
    ? acting.chrome
    : adminAccountChrome({
        slug: homeSlug,
        name: homeName,
        brand: homeTenant?.brand,
      });
  const tenantName = chrome.name;
  const [branchContext, debts] = await Promise.all([
    loadBranchContext(tenantId),
    isPlatformOperator ? [] : loadAccountDebts(),
  ]);
  if (accountIsBlocked(debts)) redirect(ADMIN_BLOCKED_PATH);
  if (!branchContext) {
    // Operador en el picker: home es el tenant platform, sin sucursales.
    if (!(isPlatformOperator && !acting)) {
      console.error("[admin] branches: no accessible active branch");
      return null;
    }
  }

  const jobRole = normalizeCollaboratorJobRole(row.job_role as string | null);
  const disabledModules = parseDisabledAccountModules(
    acting?.disabledModules ?? homeTenant?.disabled_modules,
  );
  const rolePermissions = mergePermissionsWithDefaults(
    row.permissions as PermissionMap | null,
    jobRole,
  );
  const permissions = applyDisabledAccountModules(rolePermissions, disabledModules);

  const email = (user.email ?? "").trim();
  const profileName =
    row.display_name != null ? String(row.display_name).trim() : "";
  const displayName =
    profileName ||
    email.split("@")[0]?.trim() ||
    "Administrador";

  return {
    userId: user.id,
    permissions,
    rolePermissions,
    jobRole,
    tenantId,
    tenantSlug,
    tenantName,
    tenantLogoSrc: chrome.logoSrc,
    tenantLogoPlate: chrome.plateColor,
    tenantLogoFullColor: chrome.logoFullColor,
    tenantLogoOnWhite: chrome.logoOnWhite,
    displayName,
    email,
    isPlatformOperator,
    branchContext,
    actingAccount: acting
      ? { holderName: acting.accountHolderName, storeName: acting.name }
      : null,
    disabledModules,
  };
}

/** Una sola lectura de perfil por request (layout + página + permisos de sección). */
export const loadAdminPermissions = cache(loadAdminPermissionsUncached);
