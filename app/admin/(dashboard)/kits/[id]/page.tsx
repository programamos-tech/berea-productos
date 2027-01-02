import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminBackLink } from "@/components/admin/AdminBackLink";
import { KitDeleteButton } from "@/components/admin/KitDeleteButton";
import { KitStatus } from "@/components/admin/KitStatus";
import { kitFormErrorMessage } from "@/lib/kit-form-errors";
import { loadAdminPermissions } from "@/lib/load-admin-permissions";
import { fetchKitWithItems } from "@/lib/load-product-kits";
import { formatCop } from "@/lib/money";
import {
  panelErrorTextClass,
  panelMutedClass,
  panelRowClass,
  panelSecondaryBtnClass,
  panelStrongClass,
  panelWarnTextClass,
} from "@/lib/panel-styles";
import {
  kitComponentsGrossSumCents,
  kitMarginPreview,
  maxKitsAvailableFromItems,
} from "@/lib/product-kits";
import {
  shouldUnoptimizeStorageImageUrl,
  storagePublicObjectUrl,
} from "@/lib/storage-public-url";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminKitDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const supabase = await createSupabaseServerClient();
  const [kit, perm] = await Promise.all([
    fetchKitWithItems(supabase, id),
    loadAdminPermissions(),
  ]);
  if (!kit) notFound();

  const canEdit = Boolean(perm?.permissions.kits_gestionar);
  const items = kit.items ?? [];
  const margin = kitMarginPreview(kit, items, "pos");
  const buildable = maxKitsAvailableFromItems(items, "pos");
  const img = storagePublicObjectUrl(kit.image_path);
  const description = kit.description?.trim() ?? "";
  const savings = margin.sumGrossCents - margin.saleCents;
  const errorMessage = error ? kitFormErrorMessage(error) : null;

  const money: [string, string][] = [
    ["Por separado", formatCop(margin.sumGrossCents)],
    ["El cliente ahorra", savings > 0 ? formatCop(savings) : ""],
    ["Costo sin IVA", margin.costCents > 0 ? formatCop(margin.costCents) : ""],
    [
      "Ganancia sin IVA",
      margin.costCents > 0
        ? `${margin.marginCents < 0 ? "−" : ""}${formatCop(Math.abs(margin.marginCents))} · ${Math.round(margin.marginPercent ?? 0)}%`
        : "",
    ],
  ].filter((row): row is [string, string] => Boolean(row[1]));

  return (
    <div className="w-full min-w-0">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0 max-w-2xl">
          <AdminBackLink href="/admin/kits">Kits</AdminBackLink>
          <h1 className={`text-title font-medium ${panelStrongClass}`}>
            {kit.name}
          </h1>
        </div>
        {canEdit ? (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/admin/kits/${id}/edit`}
              className={`${panelSecondaryBtnClass} px-4`}
            >
              Editar
            </Link>
            <KitDeleteButton kitId={id} kitName={kit.name} />
          </div>
        ) : null}
      </header>
      {errorMessage ? (
        <p role="alert" className={`mt-4 text-body ${panelErrorTextClass}`}>
          {errorMessage}
        </p>
      ) : null}

      <div
        className={`mt-5 grid gap-y-8 pt-6 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start lg:gap-x-10 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-x-14 ${panelRowClass}`}
      >
        <section className="min-w-0 lg:col-start-1 lg:row-start-1">
          {img || description ? (
            <div className="mb-6 flex flex-col gap-5 sm:flex-row">
              {img ? (
                <div className="relative size-40 shrink-0 overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-900">
                  <Image
                    src={img}
                    alt={kit.name}
                    fill
                    sizes="160px"
                    className="object-cover"
                    unoptimized={shouldUnoptimizeStorageImageUrl(img)}
                  />
                </div>
              ) : null}
              {description ? (
                <p
                  className={`min-w-0 max-w-[68ch] whitespace-pre-wrap text-body leading-relaxed ${panelStrongClass}`}
                >
                  {description}
                </p>
              ) : null}
            </div>
          ) : null}

          <h2 className={`text-heading font-medium ${panelStrongClass}`}>
            Qué trae
          </h2>
          {items.length === 0 ? (
            <p className={`mt-3 text-body ${panelMutedClass}`}>
              No tiene productos.
            </p>
          ) : (
            <ul role="list" className="mt-1">
              {items.map((item) => {
                const product = item.products;
                const perKit = Math.max(1, Math.floor(Number(item.quantity ?? 1)));
                const stock = Math.max(0, Number(product?.stock_local ?? 0));
                // El producto que hoy pone el límite de cuántos kits se arman.
                const limits =
                  buildable < 1
                    ? stock < perKit
                    : items.length > 1 && Math.floor(stock / perKit) === buildable;
                return (
                  <li
                    key={item.product_id}
                    className={`flex items-start justify-between gap-5 py-3.5 first:border-t-0 ${panelRowClass}`}
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/admin/products/${item.product_id}`}
                        prefetch={false}
                        className={`break-words text-body font-medium hover:underline ${panelStrongClass}`}
                      >
                        {product?.name?.trim() || "Producto"}
                      </Link>
                      <p className={`mt-0.5 text-caption ${panelMutedClass}`}>
                        {product?.reference ? `${product.reference} · ` : ""}
                        {stock < 1 ? "Sin stock" : `Hay ${stock}`}
                        {limits && buildable > 0 ? ", el que menos alcanza" : ""}
                      </p>
                      {product?.is_published === false ? (
                        <p className={`text-caption ${panelWarnTextClass}`}>
                          No está publicado: mientras siga así, el kit no se vende.
                        </p>
                      ) : limits && buildable < 1 ? (
                        <p className={`text-caption ${panelWarnTextClass}`}>
                          Falta stock para armar el kit.
                        </p>
                      ) : null}
                    </div>
                    <div className="shrink-0 text-right">
                      <p
                        className={`text-body font-medium tabular-nums ${panelStrongClass}`}
                      >
                        {perKit === 1 ? "1 unidad" : `${perKit} unidades`}
                      </p>
                      <p
                        className={`mt-0.5 text-caption tabular-nums ${panelMutedClass}`}
                      >
                        {formatCop(kitComponentsGrossSumCents([item], "pos"))}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <aside className="row-start-1 min-w-0 lg:col-start-2">
          <p className={`text-body ${panelMutedClass}`}>
            Se pueden armar en {perm?.branchContext?.active.name ?? "esta sucursal"}
          </p>
          <div className="mt-1 flex items-baseline gap-3">
            <span
              className={`text-title font-medium tabular-nums ${panelStrongClass}`}
            >
              {buildable}
            </span>
            <span className={`text-body ${panelStrongClass}`}>
              <KitStatus published={kit.is_published} buildable={buildable} />
            </span>
          </div>

          <div className={`mt-6 pt-5 ${panelRowClass}`}>
            <p className={`text-body ${panelMutedClass}`}>Precio del kit</p>
            <p
              className={`mt-1 text-title font-medium tabular-nums ${panelStrongClass}`}
            >
              {formatCop(margin.saleCents)}
            </p>
            {kit.pricing_mode === "sum_discount" ? (
              <p className={`mt-1 text-caption ${panelMutedClass}`}>
                {kit.discount_percent > 0
                  ? `${kit.discount_percent}% menos que por separado`
                  : "La suma de sus productos"}
              </p>
            ) : null}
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
