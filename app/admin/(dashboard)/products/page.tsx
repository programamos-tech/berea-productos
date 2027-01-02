import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { redirect } from "next/navigation";
import { AdminProductsPagination } from "@/components/admin/AdminProductsPagination";
import { CategoriesModal } from "@/components/admin/CategoriesModal";
import { CategoriesPanel } from "@/components/admin/CategoriesPanel";
import { ProductFiltersBar } from "@/components/admin/ProductFiltersBar";
import { ProductsTable, type ProductsTableRow } from "@/components/admin/ProductsTable";
import {
  adminProductsListHref,
  adminProductsUrlWithoutFlash,
  parseAdminProductsCategoriesModal,
  parseAdminProductsPage,
  parseAdminProductsPerPage,
} from "@/lib/admin-products-url";
import {
  fetchAdminCategoriesList,
  fetchAdminCategoriesManageList,
  fetchAdminProductsList,
} from "@/lib/supabase/admin-products-list";
import { isAccountModuleEnabled } from "@/lib/admin-account-modules";
import { loadAdminPermissions } from "@/lib/load-admin-permissions";
import { fetchCurrentBranchInventoryMap } from "@/lib/branch-inventory";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { unitPriceGrossCents } from "@/lib/product-vat-price";
import { AdminProductsFlashToast } from "@/components/admin/AdminProductsFlashToast";
import { AdminModuleHeader } from "@/components/admin/AdminModuleHeader";
import { InventorySubnav } from "@/components/admin/InventorySubnav";
import {
  adminToolbarBtnBaseClass,
  adminToolbarBtnIdleClass,
  adminToolbarIconBtnClass,
} from "@/lib/admin-ui";
import { LOW_STOCK_MAX } from "@/lib/admin-low-stock-notifications";

export const dynamic = "force-dynamic";

type Search = {
  q?: string;
  status?: string;
  category_id?: string;
  categories?: string;
  category_error?: string;
  error?: string;
  saved?: string;
  uploadError?: string;
  page?: string;
  per_page?: string;
};

function shortSku(id: string) {
  return id.replace(/-/g, "").slice(0, 8).toUpperCase();
}

type RawCategory = { name?: string | null; icon_key?: string | null };

type RawAdminProductRow = {
  id: string;
  name: string;
  reference?: string | null;
  price_cents: number;
  cost_cents?: number | null;
  cost_gross_cents?: number | null;
  has_vat?: boolean | null;
  vat_percent?: number | null;
  stock_quantity: number;
  stock_warehouse?: number;
  stock_local?: number;
  categories?: RawCategory | RawCategory[] | null;
};

function normalizeAdminProductRow(row: unknown): ProductsTableRow {
  const raw = row as RawAdminProductRow;
  const stockLocal = Math.max(0, Math.floor(Number(raw.stock_local ?? raw.stock_quantity ?? 0)));
  const category = Array.isArray(raw.categories)
    ? raw.categories[0]
    : raw.categories;
  const publicPriceCents = unitPriceGrossCents(
    raw.price_cents,
    raw.has_vat,
    raw.vat_percent,
  );
  return {
    id: raw.id,
    name: raw.name,
    code:
      (raw.reference && String(raw.reference).trim()) || shortSku(raw.id),
    categoryName: category?.name?.trim() || null,
    categoryIcon: category?.icon_key ?? null,
    publicPriceCents,
    stock: stockLocal,
  };
}

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const authPerm = await loadAdminPermissions();
  const canCreateProduct = Boolean(authPerm?.permissions.productos_crear);
  const canEditProduct = Boolean(authPerm?.permissions.productos_editar);
  const canStockUpdate = Boolean(authPerm?.permissions.stock_actualizar);
  const canManageCategories = Boolean(
    authPerm?.permissions.categorias_gestionar,
  );
  const canSeeKits = Boolean(authPerm?.permissions.kits_ver);
  const canSeeTransfers =
    isAccountModuleEnabled(authPerm?.disabledModules ?? [], "traslados") &&
    Boolean(
      authPerm?.permissions.inventario_ver || authPerm?.permissions.stock_transferir,
    );

  const spRecord = sp as Record<string, string | string[] | undefined>;
  const qParam = spRecord.q;
  const q = (
    typeof qParam === "string"
      ? qParam
      : Array.isArray(qParam)
        ? qParam[0]
        : ""
  ).trim();
  const statusRaw = spRecord.status;
  const status =
    (
      typeof statusRaw === "string"
        ? statusRaw
        : Array.isArray(statusRaw)
          ? statusRaw[0]
          : ""
    ).trim() || "all";
  const categoryRaw = spRecord.category_id;
  const categoryId = (
    typeof categoryRaw === "string"
      ? categoryRaw
      : Array.isArray(categoryRaw)
        ? categoryRaw[0]
        : ""
  ).trim();
  const err = sp.error;
  const flashSaved = sp.saved === "1" || sp.saved === "true";
  const flashUploadError =
    sp.uploadError === "1" || sp.uploadError === "true";
  const cleanProductsHref = adminProductsUrlWithoutFlash(spRecord);

  const currentPage = parseAdminProductsPage(spRecord);
  const pageSize = parseAdminProductsPerPage(spRecord);
  const showCategories = parseAdminProductsCategoriesModal(spRecord);
  const rawCategoryErr =
    typeof sp.category_error === "string" ? sp.category_error : undefined;
  const categoryFormError =
    showCategories && (rawCategoryErr === "name" || rawCategoryErr === "db")
      ? rawCategoryErr
      : undefined;

  const categoriesCloseHref = adminProductsListHref({
    q,
    status,
    category_id: categoryId,
    page: currentPage,
    per_page: pageSize,
  });
  const categoriesOpenHref = adminProductsListHref({
    q,
    status,
    category_id: categoryId,
    page: currentPage,
    per_page: pageSize,
    categories: true,
  });

  if (showCategories && !canManageCategories) {
    redirect(categoriesCloseHref);
  }

  const supabase = await createSupabaseServerClient();

  const [categoryList, listResult, categoriesManage] = await Promise.all([
    fetchAdminCategoriesList(supabase),
    fetchAdminProductsList(supabase, {
      q,
      status,
      categoryId,
      lowStockMax: LOW_STOCK_MAX,
      page: currentPage,
      pageSize,
    }),
    showCategories
      ? fetchAdminCategoriesManageList(supabase)
      : Promise.resolve({ list: [], error: false }),
  ]);

  const {
    list,
    error: queryError,
    usedFallbackSelect,
    totalCount,
  } = listResult;

  const inventoryByProduct = await fetchCurrentBranchInventoryMap(
    supabase,
    list.map((row) => String((row as { id?: string }).id ?? "")),
  );
  const productRows = list.map((row) => {
    const normalized = normalizeAdminProductRow(row);
    return {
      ...normalized,
      stock: inventoryByProduct.get(normalized.id) ?? 0,
    };
  });

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  if (!queryError && totalCount > 0 && currentPage > totalPages) {
    redirect(
      adminProductsListHref({
        q,
        status,
        category_id: categoryId,
        page: totalPages,
        per_page: pageSize,
        categories: showCategories,
      }),
    );
  }

  const hasFilters = Boolean(q.trim() || status !== "all" || categoryId);

  const listReturnHref = adminProductsListHref({
    q,
    status,
    category_id: categoryId,
    page: currentPage,
    per_page: pageSize,
    categories: showCategories,
  });

  return (
    <>
      <div className="flex w-full min-w-0 max-w-none flex-col gap-4">
        <AdminModuleHeader
          compactOnPhone
          icon="inventario"
          title="Inventario"
          branchName={authPerm?.branchContext?.active.name}
          subtitle="Catálogo compartido"
          actions={
            <>
              {canManageCategories ? (
                <Link
                  href={categoriesOpenHref}
                  scroll={false}
                  className={`${adminToolbarBtnBaseClass} ${adminToolbarBtnIdleClass}`}
                >
                  Categorías
                </Link>
              ) : null}
              <Link
                href="/admin/products"
                className={adminToolbarIconBtnClass}
                title="Quitar filtros y recargar"
                aria-label="Actualizar"
              >
                <RefreshCw
                  className="size-4 shrink-0"
                  strokeWidth={2.25}
                  aria-hidden
                />
              </Link>
              {canCreateProduct ? (
                <Link
                  href="/admin/products/new"
                  className={`${adminToolbarBtnBaseClass} ${adminToolbarBtnIdleClass} max-sm:hidden`}
                >
                  + Nuevo producto
                </Link>
              ) : null}
            </>
          }
        />

        <InventorySubnav
          active="products"
          showProducts
          showKits={canSeeKits}
          showTransfers={canSeeTransfers}
        />

        <div className="flex min-h-0 flex-col gap-4">
          {queryError ? (
            <p className="text-sm text-[#8a5a00] dark:text-amber-300">
              No se pudo cargar productos desde Supabase. Revisa la conexión y
              el esquema.
            </p>
          ) : null}

          {!queryError && usedFallbackSelect ? (
            <p className="text-sm text-[#8a5a00] dark:text-amber-300">
              La base está parcialmente migrada: se listan productos con un
              esquema compatible.
            </p>
          ) : null}

          {err === "stock" ? (
            <p className="text-sm text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)]" role="alert">
              No se pudo actualizar el stock. Intenta de nuevo.
            </p>
          ) : null}

          <ProductFiltersBar
            defaultQ={q}
            defaultStatus={status}
            defaultCategoryId={categoryId}
            defaultPerPage={pageSize}
            lowStockMax={LOW_STOCK_MAX}
            categories={categoryList}
            categoriesModalOpen={showCategories}
          />

          <section className="min-h-0 border-t border-zinc-200/70 pt-4 dark:border-zinc-800">
            {!queryError && totalCount === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  {hasFilters
                    ? "No hay productos con estos criterios."
                    : "Aún no hay productos en el catálogo."}
                </p>
                {canCreateProduct ? (
                  <Link
                    href="/admin/products/new"
                    className="mt-3 inline-block text-sm font-medium text-zinc-800 underline-offset-2 hover:underline dark:text-zinc-200"
                  >
                    Crear el primero
                  </Link>
                ) : null}
              </div>
            ) : !queryError ? (
              <>
                <ProductsTable
                  rows={productRows}
                  canEdit={canEditProduct}
                  canStock={canStockUpdate}
                  returnTo={listReturnHref}
                />

                <AdminProductsPagination
                  page={currentPage}
                  pageSize={pageSize}
                  totalCount={totalCount}
                  filters={{
                    q,
                    status,
                    category_id: categoryId,
                    categories: showCategories,
                  }}
                />
              </>
            ) : null}
          </section>
        </div>
      </div>

      {flashSaved || flashUploadError ? (
        <AdminProductsFlashToast
          saved={flashSaved}
          uploadError={flashUploadError}
          cleanHref={cleanProductsHref}
        />
      ) : null}

      {showCategories ? (
        <CategoriesModal closeHref={categoriesCloseHref}>
          <CategoriesPanel
            list={categoriesManage.list}
            loadError={categoriesManage.error}
            categoryError={categoryFormError}
          />
        </CategoriesModal>
      ) : null}
    </>
  );
}
