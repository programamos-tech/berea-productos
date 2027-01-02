import { createProduct } from "@/app/actions/admin/products";
import { AdminBackLink } from "@/components/admin/AdminBackLink";
import { ProductForm } from "@/components/admin/ProductForm";
import { AdminNewPageShell } from "@/components/admin/AdminNewPageShell";
import { adminCreateFailedMessage } from "@/lib/admin-create-failed-messages";
import { parseProductCatalogFields } from "@/lib/product-catalog-fields";
import { requireAdminPermission } from "@/lib/require-admin-permission";
import { panelErrorTextClass, panelStrongClass } from "@/lib/panel-styles";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function NewProductPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const perm = await requireAdminPermission("productos_crear");
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : undefined;

  const supabase = await createSupabaseServerClient();
  const { data: categories } = await supabase
    .from("categories")
    .select("id,name")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  const cats = categories ?? [];
  const { data: tenant } = await supabase
    .from("tenants")
    .select("storefront_config")
    .eq("id", perm.tenantId)
    .maybeSingle();
  const catalogFields = parseProductCatalogFields(tenant?.storefront_config);

  return (
    <AdminNewPageShell>
      <AdminBackLink href="/admin/products">Inventario</AdminBackLink>
      <h1 className={`mb-5 text-title font-medium ${panelStrongClass}`}>
        Nuevo producto
      </h1>

      {error ? (
        <p role="alert" className={`mb-5 text-body ${panelErrorTextClass}`}>
          {error === "reference"
            ? "La referencia es obligatoria. Completa el código del producto."
            : error === "duplicate_reference"
              ? "Ya existe un producto con esa referencia o código."
            : error === "name"
              ? "El nombre es obligatorio."
              : error === "rls"
                ? "Tu usuario no tiene permiso para crear productos."
                : adminCreateFailedMessage("product")}
        </p>
      ) : null}

      <ProductForm
        formAction={createProduct}
        categories={cats}
        catalogFields={catalogFields}
        cancelHref="/admin/products"
      />
    </AdminNewPageShell>
  );
}
