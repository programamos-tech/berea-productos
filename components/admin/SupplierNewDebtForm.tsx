"use client";

import { AdminBackLink } from "@/components/admin/AdminBackLink";
import Link from "next/link";
import { useState } from "react";
import { createSupplierDebtAction } from "@/app/actions/admin/suppliers";
import { FirstSupplierModal } from "@/components/admin/FirstSupplierModal";
import {
  AdminFormSubmitButton,
  adminPrimarySubmitButtonClass,
} from "@/components/admin/AdminFormSubmitButton";
import {
  AdminDateInput,
  ProductMoneyInput,
  productInputClass as inputClass,
  productLabelClass as labelClass,
} from "@/components/admin/product-form-primitives";

export type SupplierDebtOption = { id: string; name: string };

const cardClass =
  "border-t border-zinc-200 pt-5 dark:border-zinc-800";

export function SupplierNewDebtForm({
  suppliers,
  defaultSupplierId,
  defaultDate,
  errorCode,
}: {
  suppliers: SupplierDebtOption[];
  defaultSupplierId: string | null;
  defaultDate: string;
  errorCode?: string | null;
}) {
  const [amountCents, setAmountCents] = useState(0);
  const [issueDate, setIssueDate] = useState(defaultDate);
  const [supplierModal, setSupplierModal] = useState(errorCode === "proveedor");
  const selected =
    defaultSupplierId && suppliers.some((s) => s.id === defaultSupplierId)
      ? defaultSupplierId
      : (suppliers[0]?.id ?? "");

  const orderError =
    errorCode === "validation"
      ? "Elige un proveedor y un monto mayor a cero."
      : errorCode === "db"
        ? "No se pudo guardar la orden. Intenta de nuevo."
        : null;
  const supplierError =
    errorCode === "proveedor" ? "No se pudo crear el proveedor. Revisa el nombre e intenta de nuevo." : null;

  return (
    <div className="mx-auto w-full max-w-xl">
      <div className="mb-5">
        <AdminBackLink href="/admin/proveedores">Proveedores</AdminBackLink>
        <h1 className="text-[22px] font-medium leading-tight tracking-[-0.01em] text-zinc-900 sm:text-[28px] dark:text-zinc-100">
          Nueva orden de compra
        </h1>
        <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
          Registra el total de la orden. Después puedes ir abonando hasta saldarla.
        </p>
      </div>

      {orderError ? (
        <p className="mb-4 text-[15px] text-[#8a5a00] dark:text-amber-300">
          {orderError}
        </p>
      ) : null}

      <form action={createSupplierDebtAction} className={`${cardClass} space-y-4`}>
          <div>
            <label htmlFor="supplier_id" className={labelClass}>
              Proveedor
            </label>
            <select
              id="supplier_id"
              name="supplier_id"
              required
              defaultValue={selected}
              className={inputClass}
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-sm text-zinc-500">
              ¿No está?{" "}
              <button
                type="button"
                onClick={() => setSupplierModal(true)}
                className="font-medium text-zinc-800 underline dark:text-zinc-200"
              >
                Crear proveedor
              </button>
            </p>
          </div>
          <div>
            <label className={labelClass}>Total de la orden (COP)</label>
            <ProductMoneyInput
              name="amount_cents"
              value={amountCents}
              required
              onChange={setAmountCents}
            />
          </div>
          <div>
            <label htmlFor="issue_date" className={labelClass}>
              Fecha
            </label>
            <AdminDateInput
              id="issue_date"
              name="issue_date"
              value={issueDate}
              onChange={setIssueDate}
              required
            />
          </div>
          <div>
            <label htmlFor="notes" className={labelClass}>
              Nota (opcional)
            </label>
            <input
              id="notes"
              name="notes"
              type="text"
              className={inputClass}
              placeholder="Número de factura del proveedor, pedido…"
            />
          </div>
          <div className="flex items-center gap-2 pt-1">
            <AdminFormSubmitButton className={`${adminPrimarySubmitButtonClass} px-4 py-2.5`}>
              Guardar orden
            </AdminFormSubmitButton>
            <Link
              href="/admin/proveedores"
              className="inline-flex border border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200 h-11 items-center justify-center rounded-lg px-4 text-[15px] transition-colors"
            >
              Cancelar
            </Link>
          </div>
      </form>

      {supplierModal ? (
        <FirstSupplierModal
          returnTo="orden"
          onClose={() => setSupplierModal(false)}
          errorMessage={supplierError}
        />
      ) : null}
    </div>
  );
}
