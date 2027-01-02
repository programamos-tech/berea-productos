"use client";

import { useEffect, useState } from "react";
import { adjustProductStock } from "@/app/actions/admin/products";
import { AdminFormSubmitButton } from "@/components/admin/AdminFormSubmitButton";
import { PanelModal } from "@/components/admin/PanelModal";
import { ProductQuantityInput } from "@/components/admin/product-form-primitives";
import { formatQuantityInputGrouping } from "@/lib/money";
import {
  panelLabelClass,
  panelMutedClass,
  panelPrimaryBtnClass,
  panelRowClass,
  panelSecondaryBtnClass,
  panelStrongClass,
} from "@/lib/panel-styles";

type MovementMode = "replace" | "add";

const MODES: { id: MovementMode; title: string; hint: string }[] = [
  { id: "add", title: "Sumar", hint: "Llegó mercancía" },
  { id: "replace", title: "Corregir", hint: "Conté y hay otra cantidad" },
];

function fmtQty(n: number) {
  return n <= 0 ? "0" : formatQuantityInputGrouping(n);
}

function units(n: number) {
  return `${fmtQty(n)} ${n === 1 ? "unidad" : "unidades"}`;
}

function newSubmissionId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `sub_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

/** Ventana para ajustar el stock de la sucursal activa. Se monta al abrirla. */
export function UpdateProductStockModal({
  onClose,
  productId,
  productName,
  referenceLabel,
  stockLocal,
  returnTo,
}: {
  onClose: () => void;
  productId: string;
  productName: string;
  referenceLabel: string;
  stockLocal: number;
  returnTo: string;
}) {
  const [mode, setMode] = useState<MovementMode>("add");
  const [quantity, setQuantity] = useState(0);
  const [submissionId] = useState(newSubmissionId);
  // Si el stock cambió mientras la ventana estaba abierta, ya se guardó: se cierra.
  const [openedWith] = useState(stockLocal);

  useEffect(() => {
    if (stockLocal !== openedWith) onClose();
  }, [stockLocal, openedWith, onClose]);

  const after = mode === "add" ? stockLocal + quantity : quantity;
  const diff = after - stockLocal;

  return (
    <PanelModal
      title="Actualizar stock"
      onClose={onClose}
      description={
        <>
          <p className={`mt-1 text-body ${panelStrongClass}`}>{productName}</p>
          <p className={`text-caption ${panelMutedClass}`}>Ref. {referenceLabel}</p>
        </>
      }
    >
      <form action={adjustProductStock.bind(null, productId)}>
        <input type="hidden" name="location" value="local" />
        <input type="hidden" name="movement_mode" value={mode} />
        <input type="hidden" name="return_to" value={returnTo} />
        <input type="hidden" name="submission_id" value={submissionId} />

        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Tipo de ajuste">
          {MODES.map((option) => {
            const active = option.id === mode;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  if (active) return;
                  setMode(option.id);
                  // Al corregir se parte de lo que hay, para no dejarlo en 0 por descuido.
                  setQuantity(option.id === "replace" ? stockLocal : 0);
                }}
                className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
                  active
                    ? "border-[var(--admin-coral)] bg-[var(--admin-coral-mist)] dark:bg-zinc-800"
                    : "border-zinc-200 hover:border-zinc-300 dark:border-zinc-700 dark:hover:border-zinc-600"
                }`}
              >
                <span
                  className={`block text-body font-medium ${panelStrongClass}`}
                >
                  {option.title}
                </span>
                <span className={`block text-caption ${panelMutedClass}`}>
                  {option.hint}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-5">
          <label htmlFor="stock-cantidad" className={panelLabelClass}>
            {mode === "add" ? "Unidades que llegaron" : "Unidades que hay"}
          </label>
          <ProductQuantityInput
            key={mode}
            id="stock-cantidad"
            name="quantity"
            value={quantity}
            onChange={setQuantity}
          />
        </div>

        <dl
          aria-live="polite"
          className={`mt-5 flex items-end justify-between gap-4 pt-4 ${panelRowClass}`}
        >
          <div>
            <dt className={`text-caption ${panelMutedClass}`}>Hay</dt>
            <dd className={`text-figure tabular-nums ${panelMutedClass}`}>
              {fmtQty(stockLocal)}
            </dd>
          </div>
          <div className="text-right">
            <dt className={`text-caption ${panelMutedClass}`}>
              {diff === 0
                ? "Queda igual"
                : diff > 0
                  ? `Suben ${units(diff)}`
                  : `Bajan ${units(-diff)}`}
            </dt>
            <dd
              className={`text-title font-medium tabular-nums ${panelStrongClass}`}
            >
              {fmtQty(after)}
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className={`${panelSecondaryBtnClass} px-4`}
          >
            Cancelar
          </button>
          <AdminFormSubmitButton
            pendingLabel="Guardando…"
            disabled={diff === 0}
            className={`${panelPrimaryBtnClass} h-11 flex-1`}
          >
            {diff === 0 ? "Guardar stock" : `Dejar en ${fmtQty(after)}`}
          </AdminFormSubmitButton>
        </div>
      </form>
    </PanelModal>
  );
}
