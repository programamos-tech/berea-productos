"use client";

import { useState } from "react";
import {
  CATEGORY_ICON_OPTIONS,
  type CategoryIconKey,
} from "@/lib/category-icons";

export function CategoryIconPicker({ name = "icon_key" }: { name?: string }) {
  const [selected, setSelected] = useState<CategoryIconKey>("tag");

  return (
    <div className="space-y-2">
      <input type="hidden" name={name} value={selected} />
      <p className="text-body text-zinc-500 dark:text-zinc-400">Ícono</p>
      <div className="grid grid-cols-5 gap-2">
        {CATEGORY_ICON_OPTIONS.map(({ key, label, Icon }) => {
          const active = selected === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setSelected(key)}
              title={label}
              aria-label={label}
              aria-pressed={active}
              className={`flex h-11 items-center justify-center rounded-lg border transition ${
                active
                  ? "border-[var(--admin-coral)] bg-[var(--admin-coral-mist)] text-[var(--admin-coral-hover)] dark:bg-zinc-800 dark:text-[#b79cf6]"
                  : "border-zinc-200 text-zinc-500 hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:text-zinc-100"
              }`}
            >
              <Icon className="size-5" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
