import { AdminBackLink } from "@/components/admin/AdminBackLink";
import { BranchForm } from "@/components/admin/BranchForm";
import { requireAdminPermission } from "@/lib/require-admin-permission";
import { normalizeStorefrontColor } from "@/lib/storefront-brand";
import { parseTenantBrand } from "@/lib/tenant-brand";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";

export default async function EditBranchPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const perm = await requireAdminPermission("sucursales_gestionar");
  const { id } = await params;
  const { error } = await searchParams;
  const supabase = await createSupabaseServerClient();
  const [{ data }, { data: tenant }] = await Promise.all([
    supabase
      .from("branches")
      .select("id,name,code,logo_path,is_active,is_default,storefront_color")
      .eq("id", id)
      .eq("tenant_id", perm.tenantId)
      .maybeSingle(),
    supabase.from("tenants").select("brand").eq("id", perm.tenantId).maybeSingle(),
  ]);
  if (!data) notFound();
  const errorMessage =
    error === "color"
      ? "Elige un color hexadecimal, por ejemplo #1D4ED8."
      : error === "logo"
      ? "El logo debe ser JPG, PNG, WebP o AVIF y pesar máximo 3 MB."
      : error === "logo_upload"
        ? "No fue posible guardar el logo. Intenta nuevamente."
        : error === "duplicate"
          ? "Ya existe una sucursal con ese código."
          : error === "default_active"
            ? "La sucursal predeterminada debe permanecer activa."
            : error
              ? "No fue posible guardar los cambios."
              : null;

  return (
    <div className="space-y-5">
      <div>
        <AdminBackLink href="/admin/sucursales">Sucursales</AdminBackLink>
        <h1 className="text-[22px] font-medium leading-tight tracking-[-0.01em] text-zinc-900 sm:text-[28px] dark:text-zinc-100">Editar sucursal</h1>
      </div>
      {errorMessage ? (
        <p className="w-full max-w-2xl text-[15px] text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)]">
          {errorMessage}
        </p>
      ) : null}
      <BranchForm
        catalogColor={normalizeStorefrontColor(
          parseTenantBrand(tenant?.brand).primary_color,
        )}
        initial={{
          id: String(data.id),
          name: String(data.name),
          code: String(data.code),
          logoPath: data.logo_path ? String(data.logo_path) : null,
          isActive: data.is_active === true,
          isDefault: data.is_default === true,
          storefrontColor:
            data.storefront_color != null ? String(data.storefront_color) : null,
        }}
      />
    </div>
  );
}
