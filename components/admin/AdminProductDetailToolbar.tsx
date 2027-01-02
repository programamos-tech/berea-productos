"use client";

import Link from "next/link";
import { useState } from "react";
import { ProductDeleteConfirmForm } from "@/components/admin/ProductDeleteConfirmForm";
import { UpdateProductStockModal } from "@/components/admin/UpdateProductStockModal";

const btnIdle =
  "inline-flex h-11 shrink-0 items-center justify-center rounded-lg border border-zinc-300 bg-white px-4 text-[15px] font-medium text-zinc-900 transition hover:border-zinc-400 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-zinc-600 dark:hover:bg-zinc-800";

const btnPrimary =
  "inline-flex h-11 shrink-0 items-center justify-center rounded-lg border border-zinc-300 bg-white px-4 text-[15px] font-medium text-zinc-900 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-800";

type Props = {
  productId: string;
  productName: string;
  referenceLabel: string;
  stockLocal: number;
  canTransfer?: boolean;
};

export function AdminProductDetailToolbar({
  productId,
  productName,
  referenceLabel,
  stockLocal,
  canTransfer = false,
}: Props) {
  const [stockOpen, setStockOpen] = useState(false);

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <Link
        href={`/admin/products/${productId}/edit`}
        className={btnPrimary}
        title="Editar producto"
      >
        Editar
      </Link>
      <button
        type="button"
        onClick={() => setStockOpen(true)}
        className={btnIdle}
        title="Actualizar stock del punto"
        aria-label="Actualizar stock"
      >
        Stock
      </button>
      {canTransfer ? (
        <Link
          href={`/admin/traslados/nuevo?product=${productId}`}
          className={btnIdle}
          title="Trasladar entre sucursales"
        >
          Trasladar
        </Link>
      ) : null}
      <ProductDeleteConfirmForm
        productId={productId}
        productName={productName}
        variant="header"
      />
      <UpdateProductStockModal
        open={stockOpen}
        onClose={() => setStockOpen(false)}
        productId={productId}
        productName={productName}
        referenceLabel={referenceLabel}
        stockLocal={stockLocal}
        returnTo={`/admin/products/${productId}`}
      />
    </div>
  );
}
