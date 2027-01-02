import { notFound } from "next/navigation";
import { AdminBackLink } from "@/components/admin/AdminBackLink";
import { ProductDeleteConfirmForm } from "@/components/admin/ProductDeleteConfirmForm";
import { ProductForm } from "@/components/admin/ProductForm";
import { ProductStockButton } from "@/components/admin/ProductStockButton";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { updateProduct } from "@/app/actions/admin/products";
import type { FragranceRowInitial } from "@/components/admin/ProductFragranceRows";
import type { SizeRowState } from "@/components/admin/ProductSizeRows";
import {
  normalizeSizeOptionsFromRow,
  SIZE_UNITS,
} from "@/lib/product-size-options";
import { storagePublicObjectUrl } from "@/lib/storage-public-url";
import { parseProductCatalogFields } from "@/lib/product-catalog-fields";
import { requireAdminPermission } from "@/lib/require-admin-permission";
import { panelErrorTextClass, panelStrongClass } from "@/lib/panel-styles";
import { fetchCurrentBranchInventoryMap } from "@/lib/branch-inventory";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

type ProductRow = {
  name: string;
  description: string;
  reference?: string;
  brand?: string;
  price_cents: number;
  cost_cents?: number;
  cost_gross_cents?: number;
  stock_warehouse?: number;
  stock_local?: number;
  stock_quantity: number;
  image_path: string | null;
  is_published: boolean;
  category_id?: string | null;
  size_options?: unknown;
  size_value?: number | null;
  size_unit?: string | null;
  has_expiration?: boolean | null;
  expiration_date?: string | null;
  colors?: string[] | null;
  fragrance_options?: string[] | null;
  fragrance_option_images?: Record<string, unknown> | null;
  has_vat?: boolean | null;
  vat_percent?: number | null;
};

function fragranceRowsForEditForm(p: ProductRow): FragranceRowInitial[] {
  const imgMap =
    p.fragrance_option_images &&
    typeof p.fragrance_option_images === "object" &&
    !Array.isArray(p.fragrance_option_images)
      ? (p.fragrance_option_images as Record<string, string>)
      : {};
  const lines = Array.isArray(p.fragrance_options)
    ? p.fragrance_options.filter(
        (x): x is string => typeof x === "string" && x.trim().length > 0,
      )
    : [];
  return lines.map((label) => {
    const raw = imgMap[label];
    const path =
      typeof raw === "string" && raw.trim().length > 0 ? raw.trim() : null;
    return {
      label,
      existingImagePath: path,
      previewUrl: path ? storagePublicObjectUrl(path) : null,
    };
  });
}

function sizeRowsForEditForm(p: ProductRow): SizeRowState[] {
  const opts = normalizeSizeOptionsFromRow(p);
  return opts.map((o) => {
    const u = o.unit.trim().toLowerCase();
    const unit = (SIZE_UNITS as readonly string[]).includes(u)
      ? (u as SizeRowState["unit"])
      : "unidad";
    return { value: String(o.value), unit };
  });
}

function shortSku(id: string) {
  return id.replace(/-/g, "").slice(0, 8).toUpperCase();
}

export default async function EditProductPage({ params, searchParams }: Props) {
  const perm = await requireAdminPermission("productos_editar");
  const { id } = await params;
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : undefined;

  const supabase = await createSupabaseServerClient();
  const [{ data: product }, { data: categories }, { data: tenant }, { data: branchRows }, listingsRes] =
    await Promise.all([
    supabase.from("products").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("categories")
      .select("id,name")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("tenants")
      .select("storefront_config")
      .eq("id", perm.tenantId)
      .maybeSingle(),
    supabase
      .from("branches")
      .select("id,name,is_default")
      .eq("tenant_id", perm.tenantId)
      .eq("is_active", true)
      .order("is_default", { ascending: false }),
    supabase
      .from("product_branch_listings")
      .select("branch_id")
      .eq("product_id", id),
  ]);

  if (!product) notFound();

  const p = product as ProductRow;
  const inventory = await fetchCurrentBranchInventoryMap(supabase, [id]);
  const stockLocal = inventory.get(id) ?? 0;
  const referenceLabel =
    (p.reference ?? "").trim() || shortSku(id);

  const listingsReady = !listingsRes.error;
  const storeBranches = listingsReady
    ? (branchRows ?? []).map((branch) => ({
        id: String(branch.id),
        name: String(branch.name),
      }))
    : [];
  let listedBranchIds = listingsReady
    ? (listingsRes.data ?? []).map((row) => String(row.branch_id))
    : [];
  if (listingsReady && listedBranchIds.length === 0 && p.is_published) {
    const fallback = (branchRows ?? []).find((branch) => branch.is_default);
    if (fallback?.id) listedBranchIds = [String(fallback.id)];
  }

  return (
    <div className="w-full min-w-0">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <AdminBackLink href={`/admin/products/${id}`}>{p.name}</AdminBackLink>
          <h1 className={`text-title font-medium ${panelStrongClass}`}>
            Editar producto
          </h1>
        </div>
        <ProductDeleteConfirmForm
          productId={id}
          productName={p.name}
          variant="header"
        />
      </div>

      {error ? (
        <p role="alert" className={`mb-5 text-body ${panelErrorTextClass}`}>
          {error === "rls"
            ? "Tu usuario no tiene permiso para editar productos."
            : error === "reference"
              ? "La referencia es obligatoria."
              : error === "name"
                ? "El nombre es obligatorio."
                : "No se pudo guardar. Revisa los datos e inténtalo otra vez."}
        </p>
      ) : null}

      <ProductForm
        formAction={updateProduct.bind(null, id)}
        categories={categories ?? []}
        catalogFields={parseProductCatalogFields(tenant?.storefront_config)}
        cancelHref={`/admin/products/${id}`}
        editing={{
          stockLocal,
          currentImageUrl: storagePublicObjectUrl(p.image_path),
          storeBranches,
          listedBranchIds,
          stockAction: perm.permissions.stock_actualizar ? (
            <ProductStockButton
              productId={id}
              productName={p.name}
              referenceLabel={referenceLabel}
              stockLocal={stockLocal}
              returnTo={`/admin/products/${id}/edit`}
            />
          ) : null,
          initial: {
            name: p.name,
            reference: p.reference ?? "",
            description: p.description ?? "",
            brand: p.brand ?? "",
            categoryId: p.category_id ?? "",
            priceCents: p.price_cents,
            costCents: p.cost_cents ?? 0,
            costGrossCents: p.cost_gross_cents ?? 0,
            isPublished: p.is_published === true,
            sizeRows: sizeRowsForEditForm(p),
            hasExpiration: p.has_expiration === true,
            expirationDate: p.expiration_date ?? "",
            hasVat: p.has_vat ?? true,
            colors: Array.isArray(p.colors) ? p.colors : [],
            fragranceRows: fragranceRowsForEditForm(p),
          },
        }}
      />
    </div>
  );
}
