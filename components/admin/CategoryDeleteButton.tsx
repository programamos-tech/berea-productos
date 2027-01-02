"use client";

import { deleteCategory } from "@/app/actions/admin/categories";

export function CategoryDeleteButton({
  categoryId,
  categoryName,
}: {
  categoryId: string;
  categoryName: string;
}) {
  return (
    <form action={deleteCategory.bind(null, categoryId)} className="inline">
      <button
        type="submit"
        className="-mr-2 h-11 rounded-lg px-2 text-body text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)] hover:underline"
        onClick={(e) => {
          if (
            !confirm(
              `¿Eliminar categoría «${categoryName}»? Los productos quedarán sin categoría.`,
            )
          ) {
            e.preventDefault();
          }
        }}
      >
        Eliminar
      </button>
    </form>
  );
}
