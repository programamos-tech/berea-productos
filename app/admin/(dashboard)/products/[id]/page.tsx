import { AdminBackLink } from "@/components/admin/AdminBackLink";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductDeleteConfirmForm } from "@/components/admin/ProductDeleteConfirmForm";
import { ProductStockButton } from "@/components/admin/ProductStockButton";
import { ProductStockStatus } from "@/components/admin/ProductStockStatus";
import {
  panelMutedClass,
  panelRowClass,
  panelSecondaryBtnClass,
  panelStrongClass,
} from "@/lib/panel-styles";
import { productColorLabels } from "@/lib/product-colors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatCop, formatQuantityInputGrouping } from "@/lib/money";
import {
  formatSizeOption,
  normalizeSizeOptionsFromRow,
} from "@/lib/product-size-options";
import {
  unitPriceGrossCents,
  unitPriceNetCents,
} from "@/lib/product-vat-price";
import {
  shouldUnoptimizeStorageImageUrl,
  storagePublicObjectUrl,
} from "@/lib/storage-public-url";
import { fetchCurrentBranchInventoryMap } from "@/lib/branch-inventory";
import { isAccountModuleEnabled } from "@/lib/admin-account-modules";
import { loadAdminPermissions } from "@/lib/load-admin-permissions";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

function shortSku(id: string) {
  return id.replace(/-/g, "").slice(0, 8).toUpperCase();
}

export default async function AdminProductDetailPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();

  const { data: product } = await supabase
    .from("products")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!product) notFound();
  const [inventory, perm] = await Promise.all([
    fetchCurrentBranchInventoryMap(supabase, [id]),
    loadAdminPermissions(),
  ]);

  const raw = product as Record<string, unknown> & {
    id: string;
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
    category_id?: string | null;
    size_options?: unknown;
    size_value?: number | null;
    size_unit?: string | null;
    has_expiration?: boolean | null;
    expiration_date?: string | null;
    fragrance_options?: string[] | null;
    colors?: unknown;
    has_vat?: boolean | null;
    vat_percent?: number | null;
    is_published?: boolean | null;
  };

  let categoryName = "";
  if (raw.category_id) {
    const { data: cat } = await supabase
      .from("categories")
      .select("name")
      .eq("id", raw.category_id)
      .maybeSingle();
    if (cat?.name) categoryName = cat.name;
  }

  const brand = raw.brand?.trim() ?? "";
  const reference =
    (raw.reference && String(raw.reference).trim()) || shortSku(raw.id);
  const cost = Number(raw.cost_cents ?? 0);
  const costGross = Number(raw.cost_gross_cents ?? 0);
  const price = Number(raw.price_cents ?? 0);
  const priceNet = unitPriceNetCents(price);
  const priceGross = unitPriceGrossCents(price, raw.has_vat, raw.vat_percent);
  const stock = Math.max(0, Math.floor(inventory.get(id) ?? 0));
  const sizeOptions = normalizeSizeOptionsFromRow({
    size_options: raw.size_options,
    size_value: raw.size_value,
    size_unit: raw.size_unit,
  });
  const colors = productColorLabels(raw.colors);
  const fragrances = (raw.fragrance_options ?? []).filter(Boolean);
  const unitProfit = price - cost;
  const marginPct = price > 0 ? Math.round((unitProfit / price) * 100) : 0;
  const salePrice = raw.has_vat ? priceGross : priceNet;
  const canEdit = Boolean(perm?.permissions.productos_editar);
  const canStock = Boolean(perm?.permissions.stock_actualizar);
  const canTransfer =
    isAccountModuleEnabled(perm?.disabledModules ?? [], "traslados") &&
    Boolean(perm?.permissions.stock_transferir);

  // Solo lo que el producto tiene: las filas vacías no dicen nada.
  const facts: [string, string][] = [
    ["Referencia", reference],
    ["Categoría", categoryName],
    ["Marca", brand],
    ["Tamaños", sizeOptions.map(formatSizeOption).join(", ")],
    ["Colores", colors.join(", ")],
    ["Fragancias o tonos", fragrances.join(", ")],
    [
      "Vencimiento",
      raw.has_expiration ? raw.expiration_date || "Falta la fecha" : "",
    ],
    ["Tienda en línea", raw.is_published ? "Publicado" : "Sin publicar"],
  ].filter((fact): fact is [string, string] => Boolean(fact[1]));
  const money: [string, string][] = [
    ["Precio sin IVA", raw.has_vat ? formatCop(priceNet) : ""],
    ["Costo sin IVA", cost > 0 ? formatCop(cost) : ""],
    [
      "Costo con IVA",
      costGross > 0 && costGross !== cost ? formatCop(costGross) : "",
    ],
    [
      "Ganancia por unidad",
      cost > 0 && price > 0
        ? `${unitProfit < 0 ? "−" : ""}${formatCop(Math.abs(unitProfit))} · ${marginPct}%`
        : "",
    ],
    [
      "Invertido en stock",
      cost > 0 && stock > 0 ? formatCop(cost * stock) : "",
    ],
  ].filter((fact): fact is [string, string] => Boolean(fact[1]));

  const img = storagePublicObjectUrl(raw.image_path);
  const description = raw.description?.trim() ?? "";

  return (
    <div className="w-full min-w-0">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0 max-w-2xl">
          <AdminBackLink href="/admin/products">Inventario</AdminBackLink>
          <h1 className={`text-title font-medium ${panelStrongClass}`}>
            {raw.name}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canEdit ? (
            <Link
              href={`/admin/products/${id}/edit`}
              className={`${panelSecondaryBtnClass} px-4`}
            >
              Editar
            </Link>
          ) : null}
          {canTransfer ? (
            <Link
              href={`/admin/traslados/nuevo?product=${id}`}
              className={`${panelSecondaryBtnClass} px-4`}
            >
              Trasladar
            </Link>
          ) : null}
          {canEdit ? (
            <ProductDeleteConfirmForm
              productId={id}
              productName={raw.name}
              variant="header"
            />
          ) : null}
        </div>
      </header>

      <div
        className={`mt-5 grid gap-y-8 pt-6 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start lg:gap-x-10 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-x-14 ${panelRowClass}`}
      >
        <section className="min-w-0 lg:col-start-1 lg:row-start-1">
          {img ? (
            <div className="relative mb-6 size-40 overflow-hidden rounded-lg bg-zinc-100 sm:size-48 dark:bg-zinc-900">
              <Image
                src={img}
                alt={raw.name}
                fill
                className="object-cover"
                sizes="192px"
                unoptimized={shouldUnoptimizeStorageImageUrl(img)}
              />
            </div>
          ) : null}
          <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
            {facts.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className={`text-caption ${panelMutedClass}`}>{label}</dt>
                <dd className={`mt-0.5 break-words text-body ${panelStrongClass}`}>
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          {description ? (
            <div className={`mt-6 pt-5 ${panelRowClass}`}>
              <h2 className={`text-caption ${panelMutedClass}`}>Descripción</h2>
              <p
                className={`mt-1 max-w-[68ch] whitespace-pre-wrap text-body leading-relaxed ${panelStrongClass}`}
              >
                {description}
              </p>
            </div>
          ) : null}
        </section>

        <aside className="row-start-1 min-w-0 lg:col-start-2">
          <p className={`text-body ${panelMutedClass}`}>
            Stock en {perm?.branchContext?.active.name ?? "esta sucursal"}
          </p>
          <div className="mt-1 flex items-baseline gap-3">
            <span
              className={`text-title font-medium tabular-nums ${panelStrongClass}`}
            >
              {formatQuantityInputGrouping(stock) || "0"}
            </span>
            <span className={`text-body ${panelStrongClass}`}>
              <ProductStockStatus stock={stock} />
            </span>
          </div>
          {canStock ? (
            <ProductStockButton
              productId={id}
              productName={raw.name}
              referenceLabel={reference}
              stockLocal={stock}
              returnTo={`/admin/products/${id}`}
              className={`${panelSecondaryBtnClass} mt-3 w-full px-4`}
            />
          ) : null}

          <div className={`mt-6 pt-5 ${panelRowClass}`}>
            <p className={`text-body ${panelMutedClass}`}>
              Precio de venta{raw.has_vat ? " con IVA" : ""}
            </p>
            <p
              className={`mt-1 text-title font-medium tabular-nums ${panelStrongClass}`}
            >
              {formatCop(salePrice)}
            </p>
            <dl className="mt-4 space-y-2 text-body">
              {money.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-3">
                  <dt className={panelMutedClass}>{label}</dt>
                  <dd className={`text-right tabular-nums ${panelStrongClass}`}>
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}
