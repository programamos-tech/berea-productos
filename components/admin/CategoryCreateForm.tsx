"use client";

import { createCategory } from "@/app/actions/admin/categories";
import { AdminFormSubmitButton } from "@/components/admin/AdminFormSubmitButton";

const inputClass =
  "w-full rounded-lg border-0 bg-zinc-100 px-3 py-2.5 text-zinc-900 focus:ring-2 focus:ring-[#6b7f6a]";

export function CategoryCreateForm() {
  return (
    <form action={createCategory} className="space-y-4">
      <label className="block space-y-1.5 text-sm">
        <span className="font-medium text-zinc-800">Nombre</span>
        <input
          name="name"
          required
          className={inputClass}
          placeholder="Ej. Audio, Hogar, Ofertas"
        />
      </label>
      <AdminFormSubmitButton
        pendingLabel="Creando…"
        className="h-11 rounded-lg bg-[var(--admin-coral)] px-5 text-[15px] font-medium text-white hover:bg-[var(--admin-coral-hover)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        Crear categoría
      </AdminFormSubmitButton>
    </form>
  );
}
