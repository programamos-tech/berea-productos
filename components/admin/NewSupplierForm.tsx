"use client";

import { AdminBackLink } from "@/components/admin/AdminBackLink";
import { useMemo, useState } from "react";
import { createSupplierAction } from "@/app/actions/admin/suppliers";
import { AdminFormSubmitButton } from "@/components/admin/AdminFormSubmitButton";
import {
  productInputClass as inputClass,
  productLabelClass as labelClass,
  productSectionTitle as sectionTitle,
} from "@/components/admin/product-form-primitives";

const cardClass =
  "border-t border-zinc-200 pt-5 dark:border-zinc-800";

export function NewSupplierHeader() {
  return (
    <div className="mb-6 flex min-w-0 flex-col gap-4 sm:mb-8 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <AdminBackLink href="/admin/proveedores">Proveedores</AdminBackLink>
        <h1 className="text-[22px] font-medium leading-tight tracking-[-0.01em] text-zinc-900 sm:text-[28px] dark:text-zinc-100">
          Nuevo proveedor
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-zinc-500 dark:text-zinc-400">
          Registra el proveedor. Después cargas la orden de compra y vas abonando hasta saldarla.
        </p>
      </div>
    </div>
  );
}

export function NewSupplierForm() {
  const [name, setName] = useState("");
  const [documentId, setDocumentId] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");

  const canSubmit = name.trim().length > 0;

  const emailPreview = useMemo(() => {
    const t = email.trim();
    return t.length > 0 ? t : "—";
  }, [email]);

  return (
    <form action={createSupplierAction} className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3 lg:gap-8">
        <div className="space-y-6 lg:col-span-2">
          <section className={cardClass}>
            <h2 className={sectionTitle}>Datos del proveedor</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="ns-name" className={labelClass}>
                  Nombre o razón social <span className="text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)]">*</span>
                </label>
                <input
                  id="ns-name"
                  name="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Distribuidora American"
                  autoComplete="organization"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="ns-doc" className={labelClass}>
                  NIT / documento
                </label>
                <input
                  id="ns-doc"
                  name="document_id"
                  value={documentId}
                  onChange={(e) => setDocumentId(e.target.value)}
                  placeholder="Ej. 900123456-7"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="ns-phone" className={labelClass}>
                  Teléfono
                </label>
                <input
                  id="ns-phone"
                  name="phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Ej. 601 000 0000"
                  inputMode="tel"
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="ns-address" className={labelClass}>
                  Dirección
                </label>
                <input
                  id="ns-address"
                  name="address"
                  placeholder="Ej. Calle 20 # 15-30"
                  autoComplete="street-address"
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="ns-email" className={labelClass}>
                  Correo electrónico
                </label>
                <input
                  id="ns-email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Ej. pagos@proveedor.com"
                  autoComplete="email"
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="ns-notes" className={labelClass}>
                  Notas internas
                </label>
                <textarea
                  id="ns-notes"
                  name="notes"
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Condiciones de pago, contacto de cobranzas, etc."
                  className={inputClass}
                />
              </div>
            </div>
          </section>
        </div>

        <div className="space-y-6 lg:sticky lg:top-24 lg:col-span-1 lg:self-start">
          <section className={cardClass}>
            <h2 className={sectionTitle}>Resumen</h2>
            <div className="mt-4 text-sm border-t border-zinc-200 pt-5 dark:border-zinc-800">
              <p className="text-zinc-500 dark:text-zinc-500 text-sm">
                Proveedor
              </p>
              <dl className="mt-3 space-y-2 text-zinc-700 dark:text-zinc-300">
                <div className="flex justify-between gap-2">
                  <dt className="text-zinc-500 dark:text-zinc-400">Nombre</dt>
                  <dd className="max-w-[58%] truncate text-right font-medium text-zinc-900 dark:text-zinc-100">
                    {name.trim() || "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 border-t border-zinc-200/80 pt-2 dark:border-zinc-700/80">
                  <dt className="text-zinc-500 dark:text-zinc-400">Documento</dt>
                  <dd className="max-w-[58%] truncate text-right font-medium text-zinc-900 dark:text-zinc-100">
                    {documentId.trim() || "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 border-t border-zinc-200/80 pt-2 dark:border-zinc-700/80">
                  <dt className="text-zinc-500 dark:text-zinc-400">Correo</dt>
                  <dd className="max-w-[58%] truncate text-right font-medium text-zinc-900 dark:text-zinc-100">
                    {emailPreview}
                  </dd>
                </div>
              </dl>
              <p className="mt-3 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
                El nombre es obligatorio. El resto es opcional y puedes completarlo después.
              </p>
            </div>

            <p className="mt-5 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
              Después puedes registrar facturas de compra y abonos desde la ficha del proveedor.
            </p>

            <AdminFormSubmitButton pendingLabel="Creando…" disabled={!canSubmit}>
              Crear proveedor
            </AdminFormSubmitButton>
          </section>
        </div>
      </div>
    </form>
  );
}
