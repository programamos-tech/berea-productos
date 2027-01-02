"use client";

import { Trash2 } from "lucide-react";
import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { createKitAction, updateKitAction } from "@/app/actions/admin/kits";
import { ProductPhotoField } from "@/components/admin/ProductPhotoField";
import {
  ProductSearchPicker,
  type ProductSearchHit,
} from "@/components/admin/ProductSearchPicker";
import { ProductMoneyInput } from "@/components/admin/product-form-primitives";
import { QuantityStepper } from "@/components/admin/QuantityStepper";
import { formatCop } from "@/lib/money";
import {
  panelErrorTextClass,
  panelInputClass,
  panelLabelClass,
  panelMutedClass,
  panelPrimaryBtnClass,
  panelRowClass,
  panelSecondaryBtnClass,
  panelStrongClass,
  panelTextareaClass,
  panelWarnTextClass,
} from "@/lib/panel-styles";
import { blockSubmitIfImageTooLarge } from "@/lib/product-image-upload";
import {
  kitComponentsGrossSumCents,
  kitMarginPreview,
  kitSaleBelowCost,
  maxKitsAvailableFromItems,
  type KitComponentRow,
  type KitPricingMode,
  type ProductKitRow,
} from "@/lib/product-kits";
import { storagePublicObjectUrl } from "@/lib/storage-public-url";

type KitProduct = NonNullable<KitComponentRow["products"]>;
type Line = { product: KitProduct; quantity: number | null };

const headingClass = `text-heading font-medium ${panelStrongClass}`;
const MAX_PER_KIT = 999;

const PRICING: { id: KitPricingMode; title: string; hint: string }[] = [
  { id: "fixed", title: "Precio fijo", hint: "Tú pones el valor" },
  { id: "sum_discount", title: "Con descuento", hint: "Un % menos que por separado" },
];

function toLine(row: KitComponentRow): Line {
  const id = String(row.product_id);
  return {
    quantity: Math.max(1, Number(row.quantity ?? 1)),
    product: row.products ?? {
      id,
      name: "Producto",
      price_cents: 0,
      cost_cents: 0,
      stock_quantity: 0,
      stock_local: 0,
      stock_warehouse: 0,
      is_published: false,
      has_vat: false,
      vat_percent: null,
      reference: null,
    },
  };
}

export function KitForm({ kit }: { kit?: ProductKitRow }) {
  const [state, dispatch, pending] = useActionState(
    kit ? updateKitAction : createKitAction,
    { error: null },
  );
  const [name, setName] = useState(kit?.name ?? "");
  const [isPublished, setIsPublished] = useState(kit?.is_published ?? true);
  const [pricingMode, setPricingMode] = useState<KitPricingMode>(
    kit?.pricing_mode ?? "fixed",
  );
  const [discount, setDiscount] = useState(String(kit?.discount_percent || 10));
  const [fixedPrice, setFixedPrice] = useState(
    kit?.pricing_mode === "fixed" ? Number(kit.price_cents ?? 0) : 0,
  );
  const [lines, setLines] = useState<Line[]>(() =>
    (kit?.items ?? []).map(toLine),
  );

  const items: KitComponentRow[] = lines.map((line) => ({
    product_id: line.product.id,
    quantity: line.quantity ?? 1,
    products: line.product,
  }));
  const discountPercent = Math.min(100, Math.max(0, Number(discount) || 0));
  const priceCents = pricingMode === "fixed" ? fixedPrice : 0;
  const preview = kitMarginPreview(
    {
      pricing_mode: pricingMode,
      discount_percent: discountPercent,
      price_cents: priceCents,
    },
    items,
    "pos",
  );
  const buildable = maxKitsAvailableFromItems(items, "pos");
  const hasCost = preview.costCents > 0;
  const priced = preview.saleCents > 0;
  const savings = preview.sumGrossCents - preview.saleCents;
  const quantitiesOk = lines.every((line) => (line.quantity ?? 0) >= 1);
  const canSubmit =
    name.trim().length >= 2 && lines.length > 0 && quantitiesOk && priced;
  const missing =
    lines.length === 0
      ? "Agrega al menos un producto."
      : !quantitiesOk
        ? "Falta la cantidad de un producto."
        : !priced
          ? "Falta el precio del kit."
          : name.trim().length < 2
            ? "Falta el nombre."
            : null;

  function addProduct(hit: ProductSearchHit) {
    setLines((current) => [
      ...current,
      {
        quantity: 1,
        product: {
          id: hit.id,
          name: hit.name,
          reference: hit.reference,
          price_cents: hit.price_cents,
          cost_cents: hit.cost_cents,
          has_vat: hit.has_vat,
          vat_percent: hit.vat_percent,
          is_published: hit.is_published,
          stock_local: hit.stock_local,
          stock_quantity: hit.stock_local,
          stock_warehouse: 0,
        },
      },
    ]);
  }

  return (
    <form
      className={`grid pt-6 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start lg:gap-10 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-14 ${panelRowClass}`}
      // Si se envía antes de que cargue el JavaScript, React lo retoma por aquí; ya
      // cargado, onSubmit evita el reinicio de los campos cuando hay un error.
      action={dispatch}
      onSubmit={(event) => {
        event.preventDefault();
        if (!canSubmit || pending) return;
        if (blockSubmitIfImageTooLarge(event.currentTarget)) return;
        const data = new FormData(event.currentTarget);
        startTransition(() => dispatch(data));
      }}
    >
      {kit ? <input type="hidden" name="kit_id" value={kit.id} /> : null}
      <input type="hidden" name="pricing_mode" value={pricingMode} />
      {pricingMode === "fixed" ? null : (
        <input type="hidden" name="price_cents" value="0" />
      )}
      <input
        type="hidden"
        name="kit_items_json"
        value={JSON.stringify(
          lines.map((line) => ({
            productId: line.product.id,
            quantity: line.quantity ?? 0,
          })),
        )}
      />

      <div className="min-w-0">
        <section className="space-y-4">
          <div>
            <label htmlFor="kit-nombre" className={panelLabelClass}>
              Nombre
            </label>
            <input
              id="kit-nombre"
              name="name"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ej. Kit capilar completo"
              autoComplete="off"
              className={panelInputClass}
            />
          </div>
          <div>
            <label htmlFor="kit-descripcion" className={panelLabelClass}>
              Descripción
            </label>
            <textarea
              id="kit-descripcion"
              name="description"
              rows={(kit?.description ?? "").length > 200 ? 7 : 3}
              defaultValue={kit?.description ?? ""}
              placeholder="Opcional. La ven los clientes en la tienda."
              className={`${panelTextareaClass} resize-y`}
            />
          </div>
        </section>

        <section className={`mt-6 pt-6 ${panelRowClass}`}>
          <h2 className={headingClass}>Qué trae</h2>
          <div className="mt-3">
            <ProductSearchPicker
              id="kit-buscar"
              addedIds={lines.map((line) => line.product.id)}
              onPick={addProduct}
            />
          </div>
          {lines.length === 0 ? (
            <p className={`py-10 text-center text-body ${panelMutedClass}`}>
              Busca y agrega los productos del kit.
            </p>
          ) : (
            <ul role="list" className="mt-3">
              {items.map((item, index) => {
                const product = lines[index].product;
                const stock = Math.max(0, Number(product.stock_local ?? 0));
                const short = stock < item.quantity;
                return (
                  <li
                    key={product.id}
                    className={`flex flex-wrap items-center justify-end gap-x-3 gap-y-2 py-3 first:border-t-0 ${panelRowClass}`}
                  >
                    <div className="min-w-0 flex-1 basis-56">
                      <p
                        className={`break-words text-body font-medium ${panelStrongClass}`}
                      >
                        {product.name}
                      </p>
                      <p className={`text-caption ${panelMutedClass}`}>
                        {product.reference ? `${product.reference} · ` : ""}
                        {formatCop(kitComponentsGrossSumCents([item], "pos"))} ·{" "}
                        <span className={short ? panelWarnTextClass : undefined}>
                          {stock < 1 ? "Sin stock" : `Hay ${stock}`}
                        </span>
                      </p>
                      {product.is_published === false ? (
                        <p className={`text-caption ${panelWarnTextClass}`}>
                          No está publicado: el kit no se podrá vender.
                        </p>
                      ) : null}
                    </div>
                    <QuantityStepper
                      value={lines[index].quantity}
                      min={1}
                      max={MAX_PER_KIT}
                      label={product.name}
                      onChange={(quantity) =>
                        setLines((current) =>
                          current.map((line) =>
                            line.product.id === product.id
                              ? { ...line, quantity }
                              : line,
                          ),
                        )
                      }
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setLines((current) =>
                          current.filter((line) => line.product.id !== product.id),
                        )
                      }
                      className="-mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                      aria-label={`Quitar ${product.name}`}
                    >
                      <Trash2 className="size-4" strokeWidth={1.75} aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className={`mt-3 pt-6 ${panelRowClass}`}>
          <h2 className={headingClass}>Precio</h2>
          <div
            role="group"
            aria-label="Cómo se calcula el precio"
            className="mt-3 grid grid-cols-2 gap-2 sm:max-w-md"
          >
            {PRICING.map((option) => {
              const active = option.id === pricingMode;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPricingMode(option.id)}
                  className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
                    active
                      ? "border-[var(--admin-coral)] bg-[var(--admin-coral-mist)] dark:bg-zinc-800"
                      : "border-zinc-200 hover:border-zinc-300 dark:border-zinc-700 dark:hover:border-zinc-600"
                  }`}
                >
                  <span
                    className={`block text-body font-medium ${panelStrongClass}`}
                  >
                    {option.title}
                  </span>
                  <span className={`block text-caption ${panelMutedClass}`}>
                    {option.hint}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-4 max-w-56">
            {pricingMode === "fixed" ? (
              <>
                <label htmlFor="kit-precio" className={panelLabelClass}>
                  Lo que paga el cliente
                </label>
                <ProductMoneyInput
                  id="kit-precio"
                  name="price_cents"
                  value={fixedPrice}
                  onChange={setFixedPrice}
                />
              </>
            ) : (
              <>
                <label htmlFor="kit-descuento" className={panelLabelClass}>
                  Descuento (%)
                </label>
                <input
                  id="kit-descuento"
                  name="discount_percent"
                  inputMode="numeric"
                  autoComplete="off"
                  value={discount}
                  onChange={(event) =>
                    setDiscount(
                      event.target.value.replace(/\D/g, "").slice(0, 3),
                    )
                  }
                  className={panelInputClass}
                />
              </>
            )}
          </div>
        </section>

        <section className={`mt-6 pt-6 ${panelRowClass}`}>
          <h2 className={`mb-4 ${headingClass}`}>Foto</h2>
          <ProductPhotoField
            currentImageUrl={storagePublicObjectUrl(kit?.image_path ?? null)}
            removeName="remove_image"
          />
        </section>

        <section className={`my-6 pt-6 ${panelRowClass}`}>
          <h2 className={headingClass}>Venta</h2>
          <label
            className={`mt-2 flex min-h-11 cursor-pointer items-center gap-3 text-body ${panelStrongClass}`}
          >
            <input
              type="checkbox"
              name="is_published"
              value="on"
              checked={isPublished}
              onChange={(event) => setIsPublished(event.target.checked)}
              className="size-5 shrink-0 rounded accent-[var(--admin-coral)]"
            />
            Vender en la tienda y en el punto
          </label>
          {isPublished ? null : (
            <p className={`text-caption ${panelMutedClass}`}>
              Queda como borrador: nadie lo puede vender todavía.
            </p>
          )}
          <div className="mt-3 max-w-56">
            <label htmlFor="kit-orden" className={panelLabelClass}>
              Orden en la tienda
            </label>
            <input
              id="kit-orden"
              name="sort_order"
              type="number"
              inputMode="numeric"
              min={0}
              defaultValue={kit?.sort_order ?? 0}
              className={panelInputClass}
            />
            <p className={`mt-1.5 text-caption ${panelMutedClass}`}>
              El 0 sale primero.
            </p>
          </div>
        </section>
      </div>

      <aside
        className={`min-w-0 pt-6 lg:sticky lg:top-24 lg:border-t-0 lg:pt-0 ${panelRowClass}`}
      >
        <p className={`text-body ${panelMutedClass}`}>Precio del kit</p>
        <p
          className={`mt-1 text-title font-medium tabular-nums ${panelStrongClass}`}
        >
          {formatCop(preview.saleCents)}
        </p>
        <dl className="mt-4 space-y-2 text-body">
          {[
            {
              label: "Por separado",
              value: lines.length > 0 ? formatCop(preview.sumGrossCents) : "—",
            },
            {
              label: "El cliente ahorra",
              value: priced && savings > 0 ? formatCop(savings) : "—",
            },
            {
              label: "Costo sin IVA",
              value: hasCost ? formatCop(preview.costCents) : "—",
            },
            {
              label: "Ganancia sin IVA",
              value:
                priced && hasCost
                  ? `${preview.marginCents < 0 ? "−" : ""}${formatCop(Math.abs(preview.marginCents))}`
                  : "—",
              negative: priced && preview.marginCents < 0,
            },
            {
              label: "Se pueden armar",
              value: lines.length > 0 ? String(buildable) : "—",
            },
          ].map((row) => (
            <div key={row.label} className="flex justify-between gap-3">
              <dt className={panelMutedClass}>{row.label}</dt>
              <dd
                className={`text-right tabular-nums ${
                  row.negative ? panelErrorTextClass : panelStrongClass
                }`}
              >
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
        {priced && lines.length > 0 && kitSaleBelowCost(preview.saleCents, items) ? (
          <p className={`mt-3 text-caption ${panelErrorTextClass}`}>
            El kit se vende por debajo de lo que cuesta.
          </p>
        ) : priced && lines.length > 0 && savings < 0 ? (
          <p className={`mt-3 text-caption ${panelWarnTextClass}`}>
            El kit sale más caro que comprar los productos por separado.
          </p>
        ) : null}

        {state.error ? (
          <p role="alert" className={`mt-4 text-body ${panelErrorTextClass}`}>
            {state.error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={!canSubmit || pending}
          className={`${panelPrimaryBtnClass} mt-6 h-12 w-full`}
        >
          {pending ? "Guardando…" : kit ? "Guardar cambios" : "Crear kit"}
        </button>
        {missing ? (
          <p className={`mt-2 text-caption ${panelMutedClass}`}>{missing}</p>
        ) : null}
        <Link
          href={kit ? `/admin/kits/${kit.id}` : "/admin/kits"}
          className={`${panelSecondaryBtnClass} mt-2 w-full`}
        >
          Cancelar
        </Link>
      </aside>
    </form>
  );
}
