import {
  createCategory,
  updateCategoryListingHero,
} from "@/app/actions/admin/categories";
import type { AdminCategoryManageRow } from "@/lib/supabase/admin-products-list";
import { adminCreateFailedMessage } from "@/lib/admin-create-failed-messages";
import { CategoryDeleteButton } from "@/components/admin/CategoryDeleteButton";
import { CategoryIconPicker } from "@/components/admin/CategoryIconPicker";
import { getCategoryIconComponent, resolveCategoryIconKey } from "@/lib/category-icons";

type Props = {
  list: AdminCategoryManageRow[];
  loadError: boolean;
  categoryError?: "name" | "db";
};

export function CategoriesPanel({ list, loadError, categoryError }: Props) {
  const fieldClass =
    "min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-3 font-medium text-zinc-900 placeholder:text-zinc-400 h-11 text-base transition-colors focus:border-[var(--admin-coral)] focus:outline-none focus:ring-1 focus:ring-[var(--admin-coral)] sm:text-[15px] [&:is(textarea)]:h-auto [&:is(textarea)]:py-2.5";

  return (
    <div className="space-y-5 pr-7 sm:pr-8">
      <header className="space-y-1 border-b border-zinc-100 pb-5">
        <h1
          id="categories-modal-title"
          className="text-[22px] font-medium leading-tight tracking-[-0.01em] text-zinc-900 sm:text-[28px] dark:text-zinc-100"
        >
          Categorías
        </h1>
        <p className="text-sm text-zinc-500">
          Crea grupos y asígnalos a cada producto desde su ficha. Opcional: imagen
          ancha al entrar al listado filtrado por categoría (archivo en{" "}
          <code className="rounded bg-zinc-100 px-1 text-xs">/public</code>, p. ej.{" "}
          <code className="rounded bg-zinc-100 px-1 text-xs">bolsos.jpg</code>, o
          ruta en Storage tipo{" "}
          <code className="rounded bg-zinc-100 px-1 text-xs">
            store-banners/…
          </code>
          ).
        </p>
      </header>

      <section className="space-y-3">
        <p className="text-zinc-500 text-sm">
          Nueva categoría
        </p>
        <form action={createCategory} className="space-y-3">
          <input type="hidden" name="from" value="modal" />
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <label className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="sr-only">Nombre</span>
              <input
                name="name"
                type="text"
                autoComplete="off"
                placeholder="Nombre (ej. Audio, Hogar)"
                className={fieldClass}
              />
            </label>
            <button
              type="submit"
              className="inline-flex shrink-0 justify-center rounded-lg border border-[var(--admin-coral)] bg-[var(--admin-coral)] px-4 text-[15px] font-medium text-white transition hover:bg-[var(--admin-coral-hover)] hover:border-[var(--admin-coral-hover)] h-11 items-center"
            >
              Agregar
            </button>
          </div>
          <CategoryIconPicker />
        </form>
      </section>

      {categoryError === "name" ? (
        <p
          className="text-[15px] text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)]"
          role="alert"
        >
          Ingresa un nombre.
        </p>
      ) : null}
      {categoryError === "db" ? (
        <p
          className="text-[15px] text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)]"
          role="alert"
        >
          {adminCreateFailedMessage("category")}
        </p>
      ) : null}

      {loadError ? (
        <p className="text-[15px] text-[#8a5a00] dark:text-amber-300">
          No se pudieron cargar categorías. Verifica la migración en Supabase.
        </p>
      ) : null}

      {list.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50/50 px-6 py-10 text-center">
          <p className="text-sm text-zinc-500">Todavía no hay categorías.</p>
          <p className="mt-1 text-sm text-zinc-500">Usa el formulario de arriba para crear la primera.</p>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-zinc-500 text-sm">
            Listado ({list.length})
          </p>
          <div className="overflow-hidden rounded-xl border border-zinc-200/90 bg-white ring-1 ring-zinc-100">
            <div className="max-h-[min(52vh,420px)] overflow-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-100 bg-zinc-50/90">
                    <th className="w-12 px-3 py-2.5 text-zinc-500 text-sm font-normal">
                      Icono
                    </th>
                    <th className="min-w-[7rem] px-3 py-2.5 text-zinc-500 text-sm font-normal">
                      Nombre
                    </th>
                    <th
                      className="min-w-[14rem] px-3 py-2.5 text-zinc-500 text-sm font-normal"
                      colSpan={2}
                    >
                      Imagen en /products (hero)
                    </th>
                    <th className="w-28 px-3 py-2.5 text-right text-zinc-500 text-sm font-normal">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((c, index) => {
                    const zebra = index % 2 === 1 ? "bg-zinc-50/80" : "bg-white";
                    const Icon = getCategoryIconComponent(resolveCategoryIconKey(c.icon_key));
                    return (
                      <tr
                        key={c.id}
                        className={`border-b border-zinc-100/90 ${zebra} transition hover:bg-zinc-100/60`}
                      >
                        <td className="px-3 py-3 text-zinc-600">
                          <span className="inline-flex size-8 items-center justify-center rounded-md bg-zinc-100">
                            <Icon className="size-4" />
                          </span>
                        </td>
                        <td className="px-3 py-3 font-medium text-zinc-900">
                          {c.name}
                        </td>
                        <td className="px-3 py-3 align-top" colSpan={2}>
                          <form
                            action={updateCategoryListingHero}
                            className="flex max-w-md flex-col gap-2"
                          >
                            <input type="hidden" name="category_id" value={c.id} />
                            <input
                              name="listing_hero_image_path"
                              defaultValue={c.listing_hero_image_path ?? ""}
                              placeholder="bolsos.jpg"
                              autoComplete="off"
                              className="w-full min-w-0 rounded-md border border-zinc-200 bg-white px-2 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400"
                            />
                            <input
                              name="listing_hero_alt_text"
                              defaultValue={c.listing_hero_alt_text ?? ""}
                              placeholder="Texto alternativo (accesibilidad)"
                              autoComplete="off"
                              className="w-full min-w-0 rounded-md border border-zinc-200 bg-white px-2 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400"
                            />
                            <button
                              type="submit"
                              className="inline-flex self-start border border-zinc-300 bg-rose-900 font-medium text-white hover:bg-rose-950 h-11 items-center justify-center rounded-lg px-4 text-[15px] transition-colors"
                            >
                              Guardar imagen del listado
                            </button>
                          </form>
                        </td>
                        <td className="px-3 py-3 text-right align-middle">
                          <CategoryDeleteButton
                            categoryId={c.id}
                            categoryName={c.name}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
