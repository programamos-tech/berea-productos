"use client";

import Link from "next/link";
import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

type Props = {
  closeHref: string;
  children: React.ReactNode;
};

export function CategoriesModal({ closeHref, children }: Props) {
  const router = useRouter();

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") router.push(closeHref, { scroll: false });
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [closeHref, router]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 lg:left-64">
      <Link
        href={closeHref}
        className="absolute inset-0 cursor-default bg-zinc-950/30 dark:bg-black/50"
        aria-label="Cerrar categorías"
        tabIndex={-1}
        scroll={false}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="categories-modal-title"
        className="relative flex max-h-full w-full max-w-lg flex-col overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-lg shadow-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-950 dark:shadow-black/40"
      >
        <Link
          href={closeHref}
          scroll={false}
          className="absolute right-3 top-3.5 z-[1] inline-flex size-10 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          aria-label="Cerrar"
        >
          <X className="size-5" strokeWidth={1.75} aria-hidden />
        </Link>
        <div className="admin-panel-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5 pt-5 sm:px-6 sm:pb-6">
          {children}
        </div>
      </div>
    </div>
  );
}
