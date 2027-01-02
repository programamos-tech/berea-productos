"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { createPortal } from "react-dom";
import { adjustProductStock } from "@/app/actions/admin/products";
import { AdminFormSubmitButton } from "@/components/admin/AdminFormSubmitButton";
import { AdminPortalRoot } from "@/components/admin/AdminPortalRoot";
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

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const after = mode === "add" ? stockLocal + quantity : quantity;
  const diff = after - stockLocal;

  return createPortal(
    <AdminPortalRoot>
      <button
        type="button"
        tabIndex={-1}
        aria-label="Cerrar"
        onClick={onClose}
        className="fixed inset-0 z-[100] cursor-default bg-zinc-950/30 lg:left-64 dark:bg-black/50"
      />
      <div className="pointer-events-none fixed inset-0 z-[101] flex items-center justify-center p-3 sm:p-6 lg:left-64">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="actualizar-stock-titulo"
          className="pointer-events-auto flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-lg border border-zinc-200 bg-white text-left shadow-lg shadow-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-950 dark:shadow-black/40"
        >
          <div className="flex shrink-0 items-start justify-between gap-3 px-5 pb-4 pt-5 sm:px-6">
            <div className="min-w-0">
              <h2
                id="actualizar-stock-titulo"
                className={`text-heading font-medium ${panelStrongClass}`}
              >
                Actualizar stock
              </h2>
              <p className={`mt-1 text-body ${panelStrongClass}`}>{productName}</p>
              <p className={`text-caption ${panelMutedClass}`}>
                Ref. {referenceLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="-mr-2 inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <X className="size-5" strokeWidth={1.75} aria-hidden />
            </button>
          </div>

          <form
            action={adjustProductStock.bind(null, productId)}
            className="admin-panel-scroll min-h-0 flex-1 overflow-y-auto px-5 pb-5 sm:px-6 sm:pb-6"
          >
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
        </div>
      </div>
    </AdminPortalRoot>,
    document.body,
  );
}
