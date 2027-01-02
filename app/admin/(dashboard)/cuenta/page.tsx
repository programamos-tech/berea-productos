import { AdminModuleHeader } from "@/components/admin/AdminModuleHeader";
import { CatalogPublicLink } from "@/components/admin/CatalogPublicLink";
import { StorefrontBrandSettingsForm } from "@/components/admin/StorefrontBrandSettingsForm";
import {
  collaboratorJobRoleLabel,
  type PermissionMap,
} from "@/lib/admin-permissions";
import { permissionModulesForAccount } from "@/lib/admin-account-modules";
import { adminFilterLabelClass, adminPanelClass } from "@/lib/admin-ui";
import { loadAdminPermissions } from "@/lib/load-admin-permissions";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { buildStorefrontChrome } from "@/lib/storefront-brand";
import { tenantCatalogUrl } from "@/lib/tenancy";
import { redirect } from "next/navigation";

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("es-CO", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function grantedPermissionGroups(
  permissions: PermissionMap,
  disabledModules: Parameters<typeof permissionModulesForAccount>[0],
) {
  return permissionModulesForAccount(disabledModules)
    .map((mod) => ({
      id: mod.id,
      label: mod.label,
      items: mod.items.filter((item) => Boolean(permissions[item.key])),
    }))
    .filter((mod) => mod.items.length > 0);
}

export default async function AdminCuentaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const forbiddenNotice = sp.notice === "forbidden";
  const storefrontNotice =
    typeof sp.storefront === "string" ? sp.storefront : undefined;

  const perm = await loadAdminPermissions();
  if (!perm) redirect("/admin/login");

  const supabase = await createSupabaseServerClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) redirect("/admin/login");

  const [{ data: profile }, { data: tenant }, { data: wholesaleBranches }] =
    await Promise.all([
    supabase
      .from("profiles")
      .select("login_username, public_email, branch_label")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("tenants")
      .select("brand,storefront_config,custom_domains")
      .eq("id", perm.tenantId)
      .maybeSingle(),
    supabase
      .from("branches")
      .select("id,name,storefront_color")
      .eq("tenant_id", perm.tenantId)
      .eq("is_default", false)
      .eq("is_active", true)
      .order("name"),
  ]);
  const storefrontChrome = buildStorefrontChrome({
    tenantId: perm.tenantId,
    tenantSlug: perm.tenantSlug,
    tenantName: perm.tenantName,
    brandRaw: tenant?.brand,
    storefrontConfigRaw: tenant?.storefront_config,
  });

  const displayName = perm.displayName;
  const email = perm.email;
  const roleLabel = collaboratorJobRoleLabel(perm.jobRole);
  const username = profile?.login_username?.trim() || "—";
  const visibleModules = permissionModulesForAccount(perm.disabledModules);
  const permissionGroups = grantedPermissionGroups(
    perm.permissions,
    perm.disabledModules,
  );
  const grantedCount = permissionGroups.reduce(
    (n, g) => n + g.items.length,
    0,
  );
  const totalCount = visibleModules.reduce((n, m) => n + m.items.length, 0);

  const metaBits = [
    roleLabel,
    email || null,
    profile?.branch_label?.trim() || null,
  ].filter(Boolean);

  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      <AdminModuleHeader
        icon="cuenta"
        title="Mi cuenta"
        branchName={perm.branchContext?.active.name}
        subtitle={`${displayName}${metaBits.length ? ` · ${metaBits.join(" · ")}` : ""}`}
      />

      {forbiddenNotice ? (
        <div
          className="text-[15px] text-[#8a5a00] dark:text-amber-300"
          role="status"
        >
          No tienes permiso para abrir esa sección. Pedile al dueño que revise tu
          rol en Equipo.
        </div>
      ) : null}
      {storefrontNotice ? (
        <div
          className={`rounded-lg border px-3 py-2 text-sm ${
            storefrontNotice === "updated"
              ? "border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-100"
              : "border-zinc-300 bg-red-50 text-red-950 dark:border-zinc-700 dark:bg-red-950/40 dark:text-[var(--admin-loss-dark)]"
          }`}
          role="status"
        >
          {storefrontNotice === "updated"
            ? "La apariencia del catálogo quedó actualizada."
            : storefrontNotice === "logo"
              ? "El logo debe ser JPG, PNG, WebP o AVIF y pesar máximo 3 MB."
              : "No pudimos guardar la apariencia del catálogo."}
        </div>
      ) : null}

      <section className={`${adminPanelClass} py-7`}>
        <h2 className={adminFilterLabelClass}>Perfil</h2>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-3 lg:grid-cols-4">
          <div className="min-w-0">
            <dt className="text-sm text-zinc-500">Usuario</dt>
            <dd className="mt-0.5 truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
              {username}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-sm text-zinc-500">Correo de acceso</dt>
            <dd className="mt-0.5 truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
              {email || "—"}
            </dd>
          </div>
          {profile?.public_email?.trim() ? (
            <div className="min-w-0">
              <dt className="text-sm text-zinc-500">Correo público</dt>
              <dd className="mt-0.5 truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                {profile.public_email.trim()}
              </dd>
            </div>
          ) : null}
          <div className="min-w-0">
            <dt className="text-sm text-zinc-500">Rol</dt>
            <dd className="mt-0.5 text-sm font-medium text-zinc-900 dark:text-zinc-100">
              {roleLabel}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-sm text-zinc-500">Cuenta desde</dt>
            <dd className="mt-0.5 text-sm font-medium text-zinc-900 dark:text-zinc-100">
              {formatDate(user.created_at)}
            </dd>
          </div>
        </dl>
      </section>

      {perm.jobRole === "owner" || perm.isPlatformOperator ? (
        <section className={`${adminPanelClass} py-7`}>
          <div className="mb-5">
            <h2 className={adminFilterLabelClass}>Apariencia del catálogo</h2>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              Logo, color y datos públicos de tu tienda en línea.
            </p>
          </div>
          <CatalogPublicLink
            url={tenantCatalogUrl(
              perm.tenantSlug,
              Array.isArray(tenant?.custom_domains)
                ? (tenant.custom_domains as string[])
                : [],
            )}
          />
          <StorefrontBrandSettingsForm
            initial={{
              tradeName: storefrontChrome.name,
              logoSrc: storefrontChrome.logoSrc,
              primaryColor: storefrontChrome.primaryColor,
              tagline: storefrontChrome.tagline,
              description: storefrontChrome.description,
              announcement: storefrontChrome.announcement,
              phone: storefrontChrome.phone,
              email: storefrontChrome.email,
              whatsapp: String(
                (
                  tenant?.brand as
                    | { whatsapp?: unknown }
                    | null
                    | undefined
                )?.whatsapp ?? "",
              ),
              supportHours: storefrontChrome.supportHours,
              instagramUrl: storefrontChrome.instagramUrl ?? "",
              bankHolder: storefrontChrome.bank?.holder ?? "",
              bankTaxId: storefrontChrome.bank?.tax_id ?? "",
              bankAccount: storefrontChrome.bank?.account ?? "",
              checkoutMode: storefrontChrome.checkoutMode,
              canUseWompi: perm.tenantSlug === "aleya",
              wholesaleStores: (wholesaleBranches ?? []).map((branch) => ({
                id: String(branch.id),
                name: String(branch.name),
                color:
                  branch.storefront_color != null
                    ? String(branch.storefront_color)
                    : "",
              })),
            }}
          />
        </section>
      ) : null}

      <section className={`${adminPanelClass} py-7`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className={adminFilterLabelClass}>Permisos</h2>
          <p className="text-sm tabular-nums text-zinc-500">
            {grantedCount} de {totalCount} activos · {roleLabel}
          </p>
        </div>
        {permissionGroups.length === 0 ? (
          <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
            No tienes permisos activos. Pedile al dueño que revise tu rol en
            Equipo.
          </p>
        ) : (
          <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {permissionGroups.map((group) => (
              <div key={group.id} className="min-w-0">
                <p className="text-zinc-500 text-sm">
                  {group.label}
                </p>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {group.items.map((item) => (
                    <li key={item.key}>
                      <span className="inline-flex items-center rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1 text-sm font-medium text-zinc-800 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200">
                        {item.label}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
