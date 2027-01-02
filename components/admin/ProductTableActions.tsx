"use client";

import Link from "next/link";
import { PackagePlus, Pencil } from "lucide-react";
import { ProductStockButton } from "@/components/admin/ProductStockButton";

const actionBtnClass =
  "inline-flex size-11 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-[var(--admin-coral-mist)] hover:text-[var(--admin-coral-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-coral)] dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-[#b79cf6]";

type Props = {
  productId: string;
  productName: string;
  referenceLabel: string;
  stockLocal: number;
  canEdit: boolean;
  canStock: boolean;
  /** URL del listado (con filtros) para volver tras guardar. */
  returnTo: string;
};

/** Stock y editar; la ficha se abre tocando la fila. */
export function ProductTableActions({
  canEdit,
  canStock,
  ...product
}: Props) {
  return (
    <div
      className="flex shrink-0 items-center justify-end"
      // Ni los botones ni la ventana de stock deben abrir la ficha de la fila.
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") e.stopPropagation();
      }}
    >
      {canStock ? (
        <ProductStockButton {...product} className={actionBtnClass}>
          <PackagePlus className="size-5" strokeWidth={1.75} aria-hidden />
        </ProductStockButton>
      ) : null}
      {canEdit ? (
        <Link
          href={`/admin/products/${product.productId}/edit`}
          prefetch={false}
          className={actionBtnClass}
          title="Editar producto"
          aria-label={`Editar ${product.productName}`}
        >
          <Pencil className="size-5" strokeWidth={1.75} aria-hidden />
        </Link>
      ) : null}
    </div>
  );
}
