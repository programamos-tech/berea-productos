"use client";

import { ListFilters } from "@/components/admin/ListFilters";
import { adminFilterInputClass, adminFilterLabelClass } from "@/lib/admin-ui";

type Category = { id: string; name: string };

type Props = {
  defaultQ: string;
  defaultStatus: string;
  defaultCategoryId: string;
  defaultPerPage: number;
  lowStockMax: number;
  categories: Category[];
  /** Conserva el modal de categorías abierto al aplicar filtros. */
  categoriesModalOpen?: boolean;
};

export function ProductFiltersBar({
  defaultQ,
  defaultStatus,
  defaultCategoryId,
  defaultPerPage,
  lowStockMax,
  categories,
  categoriesModalOpen = false,
}: Props) {
  return (
    <form method="get" action="/admin/products">
      {categoriesModalOpen ? (
        <input type="hidden" name="categories" value="1" />
      ) : null}
      <input type="hidden" name="page" value="1" />
      <input type="hidden" name="per_page" value={String(defaultPerPage)} />
      <ListFilters
        className="sm:grid-cols-2 sm:gap-3 md:grid-cols-[minmax(0,1fr)_11rem_14rem] md:items-end"
        activeCount={
          Number(defaultStatus !== "all") + Number(Boolean(defaultCategoryId))
        }
        clearHref={
          defaultQ
            ? `/admin/products?q=${encodeURIComponent(defaultQ)}`
            : "/admin/products"
        }
        search={
          <div className="min-w-0 sm:col-span-2 md:col-span-1">
            <label
              htmlFor="q"
              className={`${adminFilterLabelClass} max-sm:sr-only`}
            >
              Buscar
            </label>
            <input
              id="q"
              name="q"
              type="search"
              defaultValue={defaultQ}
              placeholder="Nombre o referencia"
              enterKeyHint="search"
              className={adminFilterInputClass}
              autoComplete="off"
            />
          </div>
        }
      >
        <div className="min-w-0">
          <label htmlFor="status" className={adminFilterLabelClass}>
            Estado
          </label>
          <select
            id="status"
            name="status"
            defaultValue={defaultStatus}
            onChange={(e) => e.currentTarget.form?.requestSubmit()}
            className={adminFilterInputClass}
          >
            <option value="all">Todos</option>
            <option value="active">Publicados</option>
            <option value="draft">Borradores</option>
            <option value="low">Stock bajo (1–{lowStockMax})</option>
            <option value="out">Sin stock</option>
          </select>
        </div>
        <div className="min-w-0">
          <label htmlFor="category_id" className={adminFilterLabelClass}>
            Categoría
          </label>
          <select
            id="category_id"
            name="category_id"
            defaultValue={defaultCategoryId}
            onChange={(e) => e.currentTarget.form?.requestSubmit()}
            className={adminFilterInputClass}
          >
            <option value="">Todas</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </ListFilters>
    </form>
  );
}
