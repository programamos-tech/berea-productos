"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { AdminFormSubmitButton } from "@/components/admin/AdminFormSubmitButton";
import {
  ProductFragranceRows,
  type FragranceRowInitial,
} from "@/components/admin/ProductFragranceRows";
import { ProductPhotoField } from "@/components/admin/ProductPhotoField";
import {
  ProductSizeRows,
  type SizeRowState,
} from "@/components/admin/ProductSizeRows";
import {
  AdminDateInput,
  ProductMoneyInput,
  ProductQuantityInput,
} from "@/components/admin/product-form-primitives";
import { formatCop, formatQuantityInputGrouping } from "@/lib/money";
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
} from "@/lib/panel-styles";
import {
  defaultProductCatalogFields,
  type ProductCatalogFields,
} from "@/lib/product-catalog-fields";
import { PRODUCT_COLOR_OPTIONS, productColorSwatchClass } from "@/lib/product-colors";
import { blockSubmitIfImageTooLarge } from "@/lib/product-image-upload";
import { SALE_VAT_PERCENT, unitPriceGrossCents } from "@/lib/product-vat-price";

export type ProductCategoryOption = { id: string; name: string };
export type ProductStoreBranchOption = { id: string; name: string };

export type ProductFormInitial = {
  name: string;
  reference: string;
  description: string;
  brand: string;
  categoryId: string;
  priceCents: number;
  costCents: number;
  costGrossCents: number;
  isPublished: boolean;
  sizeRows: SizeRowState[];
  hasExpiration: boolean;
  expirationDate: string;
  hasVat: boolean;
  colors: string[];
  fragranceRows: FragranceRowInitial[];
};

const EMPTY_PRODUCT: ProductFormInitial = {
  name: "",
  reference: "",
  description: "",
  brand: "",
  categoryId: "",
  priceCents: 0,
  costCents: 0,
  costGrossCents: 0,
  isPublished: true,
  sizeRows: [],
  hasExpiration: false,
  expirationDate: "",
  hasVat: true,
  colors: [],
  fragranceRows: [],
};

type Props = {
  formAction: (formData: FormData) => void;
  categories: ProductCategoryOption[];
  catalogFields?: ProductCatalogFields;
  cancelHref: string;
  /** Producto que se edita. Sin él, el formulario crea uno nuevo. */
  editing?: {
    initial: ProductFormInitial;
    stockLocal: number;
    currentImageUrl: string | null;
    storeBranches: ProductStoreBranchOption[];
    listedBranchIds: string[];
    /** Botón que abre la ventana de stock. */
    stockAction: ReactNode;
  };
};

const required = (
  <span className={panelErrorTextClass} aria-hidden>
    *
  </span>
);

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={`${panelRowClass} py-6 first:border-t-0 first:pt-0`}>
      <h2 className={`mb-4 text-heading font-medium ${panelStrongClass}`}>
        {title}
      </h2>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function CheckRow({
  label,
  ...input
}: { label: string } & Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "type" | "className"
>) {
  return (
    <label
      className={`flex min-h-11 cursor-pointer items-center gap-3 text-body ${panelStrongClass}`}
    >
      <input
        type="checkbox"
        className="size-5 shrink-0 rounded accent-[var(--admin-coral)]"
        {...input}
      />
      {label}
    </label>
  );
}

/** Crear y editar producto: la misma pantalla, en el mismo orden. */
export function ProductForm({
  formAction,
  categories,
  catalogFields = defaultProductCatalogFields(),
  cancelHref,
  editing,
}: Props) {
  const initial = editing?.initial ?? EMPTY_PRODUCT;
  const [name, setName] = useState(initial.name);
  const [reference, setReference] = useState(initial.reference);
  const [description, setDescription] = useState(initial.description);
  const [brand, setBrand] = useState(initial.brand);
  const [categoryId, setCategoryId] = useState(initial.categoryId);
  const [stockLocal, setStockLocal] = useState(0);
  const [costCents, setCostCents] = useState(initial.costCents);
  const [costGrossCents, setCostGrossCents] = useState(initial.costGrossCents);
  const [priceCents, setPriceCents] = useState(initial.priceCents);
  const [hasVat, setHasVat] = useState(initial.hasVat);
  const [colors, setColors] = useState(initial.colors);
  const [hasExpiration, setHasExpiration] = useState(initial.hasExpiration);
  const [expirationDate, setExpirationDate] = useState(initial.expirationDate);
  const [isPublished, setIsPublished] = useState(initial.isPublished);
  const [listedBranches, setListedBranches] = useState(
    editing?.listedBranchIds ?? [],
  );
  const [photoKey, setPhotoKey] = useState(0);

  const salePriceCents = unitPriceGrossCents(priceCents, hasVat, null);
  const unitProfit = priceCents - costCents;
  const stock = editing ? editing.stockLocal : stockLocal;
  // Un color guardado que ya no está en la lista se sigue mostrando, para no perderlo.
  const known = PRODUCT_COLOR_OPTIONS.map((c) => c.toLowerCase());
  const colorChoices = [
    ...PRODUCT_COLOR_OPTIONS,
    ...initial.colors.filter((c) => !known.includes(c.toLowerCase())),
  ];
  const hasColor = (color: string) =>
    colors.some((c) => c.toLowerCase() === color.toLowerCase());
  const hasVariants =
    catalogFields.sizes || catalogFields.colors || catalogFields.fragrances;
  const storeBranches = editing?.storeBranches ?? [];

  return (
    <form
      action={formAction}
      className={`grid pt-6 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start lg:gap-10 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-14 ${panelRowClass}`}
      onSubmit={(e) => {
        if (blockSubmitIfImageTooLarge(e.currentTarget)) e.preventDefault();
      }}
      onReset={(e) => {
        // La ventana de stock tiene su propio formulario y su evento también llega aquí.
        if (e.target === e.currentTarget) setPhotoKey((k) => k + 1);
      }}
    >
      {editing ? null : (
        <>
          <input type="hidden" name="is_published" value="on" />
          <input type="hidden" name="stock_warehouse" value="0" />
        </>
      )}
      {hasVat ? (
        <input type="hidden" name="vat_percent" value={String(SALE_VAT_PERCENT)} />
      ) : null}

      <div className="min-w-0">
        <Section title="Datos del producto">
          <div>
            <label htmlFor="producto-nombre" className={panelLabelClass}>
              Nombre {required}
            </label>
            <input
              id="producto-nombre"
              name="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Como lo busca quien vende"
              autoComplete="off"
              className={panelInputClass}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="producto-referencia" className={panelLabelClass}>
                Referencia {required}
              </label>
              <input
                id="producto-referencia"
                name="reference"
                required
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="Código único"
                autoComplete="off"
                className={panelInputClass}
              />
            </div>
            {catalogFields.category ? (
              <div>
                <label htmlFor="producto-categoria" className={panelLabelClass}>
                  Categoría
                </label>
                <select
                  id="producto-categoria"
                  name="category_id"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className={panelInputClass}
                >
                  <option value="">Sin categoría</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
            {catalogFields.brand ? (
              <div>
                <label htmlFor="producto-marca" className={panelLabelClass}>
                  Marca
                </label>
                <input
                  id="producto-marca"
                  name="brand"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  autoComplete="off"
                  className={panelInputClass}
                />
              </div>
            ) : null}
          </div>
          <div>
            <label htmlFor="producto-descripcion" className={panelLabelClass}>
              Descripción
            </label>
            <textarea
              id="producto-descripcion"
              name="description"
              rows={description.length > 200 ? 7 : 3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Opcional. La ven los clientes en la tienda."
              className={`${panelTextareaClass} resize-y`}
            />
          </div>
        </Section>

        <Section title="Precio">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="producto-costo" className={panelLabelClass}>
                Costo sin IVA {required}
              </label>
              <ProductMoneyInput
                id="producto-costo"
                name="cost_cents"
                value={costCents}
                onChange={setCostCents}
                required
              />
            </div>
            <div>
              <label htmlFor="producto-costo-iva" className={panelLabelClass}>
                Costo con IVA
              </label>
              <ProductMoneyInput
                id="producto-costo-iva"
                name="cost_gross_cents"
                value={costGrossCents}
                onChange={setCostGrossCents}
              />
            </div>
            <div>
              <label htmlFor="producto-precio" className={panelLabelClass}>
                Precio {hasVat ? "sin IVA" : "de venta"} {required}
              </label>
              <ProductMoneyInput
                id="producto-precio"
                name="price_cents"
                value={priceCents}
                onChange={setPriceCents}
                required
              />
            </div>
            <div className="sm:pt-[1.7rem]">
              <CheckRow
                label={`Cobra IVA (${SALE_VAT_PERCENT}%)`}
                name="has_vat"
                value="on"
                checked={hasVat}
                onChange={(e) => setHasVat(e.target.checked)}
              />
            </div>
          </div>
          {hasVat ? (
            <p className={`text-caption ${panelMutedClass}`}>
              El cliente paga{" "}
              <span className={`font-medium ${panelStrongClass}`}>
                {formatCop(salePriceCents)}
              </span>
              , con el IVA sumado y redondeado a la centena.
            </p>
          ) : null}
        </Section>

        <Section title="Stock">
          {editing ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className={`text-body ${panelMutedClass}`}>
                <span
                  className={`mr-1.5 text-figure font-medium tabular-nums ${panelStrongClass}`}
                >
                  {formatQuantityInputGrouping(stock) || "0"}
                </span>
                unidades en esta sucursal
              </p>
              {editing.stockAction}
            </div>
          ) : (
            <div className="max-w-56">
              <label htmlFor="producto-stock" className={panelLabelClass}>
                Unidades en esta sucursal
              </label>
              <ProductQuantityInput
                id="producto-stock"
                name="stock_local"
                value={stockLocal}
                onChange={setStockLocal}
              />
            </div>
          )}
        </Section>

        <Section title="Foto">
          <ProductPhotoField
            key={photoKey}
            currentImageUrl={editing?.currentImageUrl}
          />
        </Section>

        {hasVariants ? (
          <Section title="Presentaciones">
            {catalogFields.sizes ? (
              <ProductSizeRows initialRows={initial.sizeRows} />
            ) : null}
            {catalogFields.colors ? (
              <fieldset>
                <legend className={panelLabelClass}>Colores</legend>
                <div className="flex flex-wrap gap-2">
                  {colorChoices.map((color) => {
                    const checked = hasColor(color);
                    return (
                      <label
                        key={color}
                        className={`inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 text-body transition-colors focus-within:ring-1 focus-within:ring-[var(--admin-coral)] ${panelStrongClass} ${
                          checked
                            ? "border-[var(--admin-coral)] bg-[var(--admin-coral-mist)] dark:bg-zinc-800"
                            : "border-zinc-200 hover:border-zinc-300 dark:border-zinc-700 dark:hover:border-zinc-600"
                        }`}
                      >
                        <input
                          type="checkbox"
                          name="colors"
                          value={color}
                          checked={checked}
                          onChange={(e) =>
                            setColors((prev) =>
                              e.target.checked
                                ? [...prev, color]
                                : prev.filter(
                                    (c) =>
                                      c.toLowerCase() !== color.toLowerCase(),
                                  ),
                            )
                          }
                          className="sr-only"
                        />
                        <span
                          className={`size-3 rounded-full ${productColorSwatchClass(color)}`}
                          aria-hidden
                        />
                        {color}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ) : null}
            {catalogFields.fragrances ? (
              <ProductFragranceRows initialRows={initial.fragranceRows} />
            ) : null}
          </Section>
        ) : null}

        {catalogFields.expiration ? (
          <Section title="Vencimiento">
            <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2 sm:items-center">
              <CheckRow
                label="Tiene fecha de vencimiento"
                name="has_expiration"
                checked={hasExpiration}
                onChange={(e) => {
                  setHasExpiration(e.target.checked);
                  if (!e.target.checked) setExpirationDate("");
                }}
              />
              {hasExpiration ? (
                <div>
                  <label htmlFor="producto-vence" className="sr-only">
                    Fecha de vencimiento
                  </label>
                  <AdminDateInput
                    id="producto-vence"
                    name="expiration_date"
                    value={expirationDate}
                    onChange={setExpirationDate}
                    allowEmpty
                    emptyLabel="Elegir fecha"
                  />
                </div>
              ) : null}
            </div>
          </Section>
        ) : null}

        {editing ? (
          <Section title="Tienda en línea">
            {storeBranches.length > 0 ? (
              <div>
                <input type="hidden" name="branch_listings_present" value="1" />
                <p className={`mb-1 text-body ${panelMutedClass}`}>
                  Se ve en la tienda de
                </p>
                {storeBranches.map((branch) => (
                  <CheckRow
                    key={branch.id}
                    label={branch.name}
                    name="branch_listing"
                    value={branch.id}
                    checked={listedBranches.includes(branch.id)}
                    onChange={(e) =>
                      setListedBranches((current) =>
                        e.target.checked
                          ? [...current, branch.id]
                          : current.filter((id) => id !== branch.id),
                      )
                    }
                  />
                ))}
              </div>
            ) : (
              <CheckRow
                label="Publicado en la tienda"
                name="is_published"
                value="on"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
              />
            )}
          </Section>
        ) : null}
      </div>

      <aside
        className={`min-w-0 pt-6 lg:sticky lg:top-24 lg:border-t-0 lg:pt-0 ${panelRowClass}`}
      >
        <p className={`text-body ${panelMutedClass}`}>Precio de venta</p>
        <p
          className={`mt-1 text-title font-medium tabular-nums ${panelStrongClass}`}
        >
          {formatCop(salePriceCents)}
        </p>
        <dl className="mt-4 space-y-2 text-body">
          <div className="flex justify-between gap-3">
            <dt className={panelMutedClass}>Costo</dt>
            <dd className={`tabular-nums ${panelStrongClass}`}>
              {formatCop(costCents)}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className={panelMutedClass}>Ganancia por unidad</dt>
            <dd
              className={`tabular-nums ${
                unitProfit < 0 ? panelErrorTextClass : panelStrongClass
              }`}
            >
              {priceCents > 0 && costCents > 0
                ? `${unitProfit < 0 ? "−" : ""}${formatCop(Math.abs(unitProfit))}`
                : "—"}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className={panelMutedClass}>Stock</dt>
            <dd className={`tabular-nums ${panelStrongClass}`}>
              {formatQuantityInputGrouping(stock) || "0"}
            </dd>
          </div>
        </dl>
        {priceCents > 0 && unitProfit < 0 ? (
          <p className={`mt-3 text-caption ${panelErrorTextClass}`}>
            El precio está por debajo del costo.
          </p>
        ) : null}
        <AdminFormSubmitButton
          pendingLabel={editing ? "Guardando…" : "Creando…"}
          className={`${panelPrimaryBtnClass} mt-6 h-12 w-full`}
        >
          {editing ? "Guardar cambios" : "Crear producto"}
        </AdminFormSubmitButton>
        <Link
          href={cancelHref}
          className={`${panelSecondaryBtnClass} mt-2 w-full`}
        >
          Cancelar
        </Link>
      </aside>
    </form>
  );
}
