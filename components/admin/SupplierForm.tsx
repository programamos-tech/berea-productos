"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import {
  createSupplierAction,
  updateSupplierAction,
} from "@/app/actions/admin/suppliers";
import {
  panelErrorTextClass,
  panelInputClass,
  panelLabelClass,
  panelMutedClass,
  panelPrimaryBtnClass,
  panelRowClass,
  panelSecondaryBtnClass,
  panelStrongClass,
  panelTextareaClass,
} from "@/lib/panel-styles";

export type SupplierFormValues = {
  id: string;
  name: string;
  document_id: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
};

/** Crear y editar un proveedor. */
export function SupplierForm({
  supplier,
  next,
}: {
  supplier?: SupplierFormValues;
  /** `orden`: al crearlo se sigue con su orden de compra. */
  next?: "orden";
}) {
  const [state, dispatch, pending] = useActionState(
    supplier ? updateSupplierAction.bind(null, supplier.id) : createSupplierAction,
    { error: null },
  );
  const [name, setName] = useState(supplier?.name ?? "");
  const canSubmit = name.trim().length > 0 && !pending;

  const field = (
    key: "document_id" | "phone" | "email" | "address",
    label: string,
    props: React.InputHTMLAttributes<HTMLInputElement>,
    className = "",
  ) => (
    <div className={className}>
      <label htmlFor={`proveedor-${key}`} className={panelLabelClass}>
        {label}
      </label>
      <input
        id={`proveedor-${key}`}
        name={key}
        defaultValue={supplier?.[key] ?? ""}
        className={panelInputClass}
        {...props}
      />
    </div>
  );

  return (
    <form
      className={`grid pt-6 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start lg:gap-10 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-14 ${panelRowClass}`}
      action={dispatch}
      onSubmit={(event) => {
        // Así no se borra lo escrito cuando el servidor devuelve un error.
        event.preventDefault();
        if (!canSubmit) return;
        const data = new FormData(event.currentTarget);
        startTransition(() => dispatch(data));
      }}
    >
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="proveedor-name" className={panelLabelClass}>
            Nombre <span className={panelErrorTextClass}>*</span>
          </label>
          <input
            id="proveedor-name"
            name="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej. Distribuidora del Caribe"
            autoComplete="organization"
            className={panelInputClass}
          />
        </div>
        {field("document_id", "NIT", { placeholder: "Ej. 900123456-7" })}
        {field("phone", "Teléfono", {
          placeholder: "Ej. 300 000 0000",
          inputMode: "tel",
          autoComplete: "tel",
        })}
        {field("email", "Correo", {
          type: "email",
          placeholder: "Ej. pagos@proveedor.com",
          autoComplete: "email",
        })}
        {field("address", "Dirección", {
          placeholder: "Ej. Calle 20 # 15-30",
          autoComplete: "street-address",
        })}
        <div className="sm:col-span-2">
          <label htmlFor="proveedor-notes" className={panelLabelClass}>
            Notas
          </label>
          <textarea
            id="proveedor-notes"
            name="notes"
            rows={3}
            defaultValue={supplier?.notes ?? ""}
            placeholder="Condiciones de pago, a quién llamar"
            className={panelTextareaClass}
          />
        </div>
      </div>

      <aside
        className={`mt-6 min-w-0 pt-6 lg:sticky lg:top-24 lg:mt-0 lg:border-t-0 lg:pt-0 ${panelRowClass}`}
      >
        <p className={`text-body ${panelMutedClass}`}>Proveedor</p>
        <p className={`mt-1 break-words text-heading font-medium ${panelStrongClass}`}>
          {name.trim() || "Sin nombre"}
        </p>
        {state.error ? (
          <p role="alert" className={`mt-4 text-body ${panelErrorTextClass}`}>
            {state.error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={!canSubmit}
          className={`${panelPrimaryBtnClass} mt-5 h-12 w-full`}
        >
          {pending
            ? "Guardando…"
            : supplier
              ? "Guardar cambios"
              : next
                ? "Crear y seguir con la orden"
                : "Crear proveedor"}
        </button>
        <Link
          href={supplier ? `/admin/proveedores/${supplier.id}` : "/admin/proveedores"}
          className={`${panelSecondaryBtnClass} mt-2 w-full`}
        >
          Cancelar
        </Link>
      </aside>
    </form>
  );
}
