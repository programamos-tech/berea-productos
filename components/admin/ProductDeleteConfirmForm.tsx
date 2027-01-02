"use client";

import { Trash2 } from "lucide-react";
import { deleteProduct } from "@/app/actions/admin/products";
import { adminButtonCancelClass } from "@/lib/admin-ui";
import { type ReactNode, useRef, useTransition } from "react";

const dialogClass =
  "fixed left-1/2 top-1/2 z-[200] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-zinc-200 bg-white p-6 text-zinc-900 shadow-lg shadow-zinc-900/10 max-h-[min(90dvh,100%)] overflow-y-auto dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 [&::backdrop]:bg-zinc-950/50";

type Props = {
  productId: string;
  productName: string;
  className?: string;
  children?: ReactNode;
  /** Botón ícono (barra detalle), chip del header de edición, o bloque con texto. */
  variant?: "block" | "toolbar" | "header";
};

export function ProductDeleteConfirmForm({
  productId,
  productName,
  className,
  children,
  variant = "block",
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [pending, startTransition] = useTransition();

  const openDialog = () => {
    dialogRef.current?.showModal();
  };

  const closeDialog = () => {
    if (!pending) dialogRef.current?.close();
  };

  const confirmDelete = () => {
    startTransition(() => {
      void deleteProduct(productId);
    });
  };

  const dialog = (
    <dialog
      ref={dialogRef}
      aria-labelledby="product-delete-dialog-title"
      className={dialogClass}
      onCancel={(e) => {
        if (pending) e.preventDefault();
      }}
    >
      <h2 id="product-delete-dialog-title" className="text-lg font-medium text-zinc-900 dark:text-zinc-100">
        ¿Eliminar este producto?
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
        Se va a borrar{" "}
        <span className="font-medium text-zinc-800 dark:text-zinc-200">«{productName}»</span> del
        catálogo. Esta acción no se puede deshacer.
      </p>
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          disabled={pending}
          className={adminButtonCancelClass}
          onClick={closeDialog}
        >
          Cancelar
        </button>
        <button
          type="button"
          disabled={pending}
          className="rounded-lg bg-[#b3434a] px-4 text-[15px] font-medium text-white transition hover:bg-[#9c383f] disabled:opacity-60 inline-flex h-11 items-center justify-center"
          onClick={confirmDelete}
        >
          {pending ? "Eliminando…" : "Sí, eliminar"}
        </button>
      </div>
    </dialog>
  );

  if (variant === "toolbar") {
    return (
      <>
        <button
          type="button"
          title="Eliminar producto"
          aria-label="Eliminar producto"
          className="inline-flex size-8 items-center justify-center rounded-md border border-zinc-300 bg-white text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)] transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-transparent dark:hover:bg-zinc-800"
          onClick={openDialog}
        >
          <Trash2 className="size-4 shrink-0" strokeWidth={1.75} aria-hidden />
        </button>
        {dialog}
      </>
    );
  }

  if (variant === "header") {
    return (
      <>
        <button
          type="button"
          title="Eliminar producto"
          aria-label="Eliminar producto"
          className="inline-flex items-center justify-center border border-zinc-300 bg-white font-medium text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)] hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950 dark:hover:bg-zinc-800 h-11 rounded-lg px-4 text-[15px] transition-colors"
          onClick={openDialog}
        >
          Eliminar
        </button>
        {dialog}
      </>
    );
  }

  return (
    <div className={className}>
      {children}
      <button
        type="button"
        className="mt-3 text-sm font-medium text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)] hover:underline"
        onClick={openDialog}
      >
        Eliminar producto
      </button>
      {dialog}
    </div>
  );
}
