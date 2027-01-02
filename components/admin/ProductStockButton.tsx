"use client";

import { useState } from "react";
import { UpdateProductStockModal } from "@/components/admin/UpdateProductStockModal";
import { panelSecondaryBtnClass } from "@/lib/panel-styles";

/** Botón «Actualizar stock» con su ventana. */
export function ProductStockButton({
  className = `${panelSecondaryBtnClass} px-4`,
  children = "Actualizar stock",
  ...product
}: {
  productId: string;
  productName: string;
  referenceLabel: string;
  stockLocal: number;
  /** A dónde volver después de guardar. */
  returnTo: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={`Actualizar stock de ${product.productName}`}
        className={className}
      >
        {children}
      </button>
      {open ? (
        <UpdateProductStockModal {...product} onClose={() => setOpen(false)} />
      ) : null}
    </>
  );
}
