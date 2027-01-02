import { createCategory } from "@/app/actions/admin/categories";
import type { AdminCategoryManageRow } from "@/lib/supabase/admin-products-list";
import { adminCreateFailedMessage } from "@/lib/admin-create-failed-messages";
import { AdminFormSubmitButton } from "@/components/admin/AdminFormSubmitButton";
import { CategoryDeleteButton } from "@/components/admin/CategoryDeleteButton";
import { CategoryIconPicker } from "@/components/admin/CategoryIconPicker";
import { getCategoryIconComponent, resolveCategoryIconKey } from "@/lib/category-icons";
import {
  panelErrorTextClass,
  panelInputClass,
  panelLabelClass,
  panelMutedClass,
  panelPrimaryBtnClass,
  panelRowClass,
  panelStrongClass,
  panelWarnTextClass,
} from "@/lib/panel-styles";

type Props = {
  list: AdminCategoryManageRow[];
  loadError: boolean;
  categoryError?: "name" | "db";
};

export function CategoriesPanel({ list, loadError, categoryError }: Props) {
  return (
    <div>
      <h2
        id="categories-modal-title"
        className={`pr-10 text-heading font-medium ${panelStrongClass}`}
      >
        Categorías
      </h2>

      <form action={createCategory} className="mt-4 space-y-4">
        <input type="hidden" name="from" value="modal" />
        <div>
          <label htmlFor="categoria-nombre" className={panelLabelClass}>
            Nueva categoría
          </label>
          <div className="flex gap-2">
            <input
              id="categoria-nombre"
              name="name"
              required
              autoComplete="off"
              placeholder="Ej. Cuidado del cabello"
              className={panelInputClass}
            />
            <AdminFormSubmitButton
              pendingLabel="Agregando…"
              className={`${panelPrimaryBtnClass} h-11 shrink-0`}
            >
              Agregar
            </AdminFormSubmitButton>
          </div>
        </div>
        <CategoryIconPicker />
        {categoryError ? (
          <p role="alert" className={`text-body ${panelErrorTextClass}`}>
            {categoryError === "name"
              ? "Ingresa un nombre."
              : adminCreateFailedMessage("category")}
          </p>
        ) : null}
      </form>

      {loadError ? (
        <p role="alert" className={`mt-6 text-body ${panelWarnTextClass}`}>
          No se pudieron cargar las categorías. Recarga la página.
        </p>
      ) : list.length === 0 ? (
        <p className={`mt-6 py-6 text-center text-body ${panelMutedClass}`}>
          Todavía no hay categorías.
        </p>
      ) : (
        <ul role="list" className="mt-6">
          {list.map((c) => {
            const Icon = getCategoryIconComponent(resolveCategoryIconKey(c.icon_key));
            return (
              <li
                key={c.id}
                className={`flex min-h-14 items-center gap-3 ${panelRowClass}`}
              >
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-[var(--admin-coral-mist)] text-[var(--admin-coral-hover)] dark:bg-zinc-800 dark:text-[#b79cf6]">
                  <Icon className="size-4" aria-hidden />
                </span>
                <span className={`min-w-0 flex-1 text-body ${panelStrongClass}`}>
                  {c.name}
                </span>
                <CategoryDeleteButton categoryId={c.id} categoryName={c.name} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
