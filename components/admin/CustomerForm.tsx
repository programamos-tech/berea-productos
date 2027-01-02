"use client";

import Link from "next/link";
import { useId, useMemo, useState, type ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import {
  createStoreCustomer,
  updateStoreCustomer,
} from "@/app/actions/admin/store-customers";
import { AdminFormSubmitButton } from "@/components/admin/AdminFormSubmitButton";
import { AdminModuleHeader } from "@/components/admin/AdminModuleHeader";
import { clampWholesaleDiscountPercent } from "@/lib/customer-wholesale-pricing";

const mutedClass = "text-zinc-500 dark:text-zinc-400";

const labelClass = "mb-1.5 block text-[15px] text-zinc-900 dark:text-zinc-100";

const fieldClass =
  "w-full rounded-lg border border-zinc-300 bg-white px-3.5 text-base text-zinc-900 transition-colors placeholder:text-zinc-400 focus:border-[var(--admin-coral)] focus:outline-none focus:ring-1 focus:ring-[var(--admin-coral)] sm:text-[15px] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500";
const inputClass = `${fieldClass} h-11`;
const textareaClass = `${fieldClass} py-2.5 leading-normal`;

const choiceClass = "size-[18px] shrink-0 accent-[var(--admin-coral)]";

const textButtonClass =
  "inline-flex min-h-11 items-center rounded-lg text-[15px] font-medium underline-offset-2 hover:underline";

const LABEL_OPTIONS = ["Casa", "Oficina", "Negocio", "Otro"] as const;
type LabelOption = (typeof LABEL_OPTIONS)[number];

export type CustomerAddressRow = {
  label: string;
  address_line: string | null;
  reference: string | null;
};

export type CustomerFormInitial = {
  customerId: string;
  name: string;
  email: string;
  phone: string;
  documentId: string;
  documentType: "cc" | "nit";
  requiresElectronicInvoice: boolean;
  customerKind: string;
  wholesaleDiscountPercent: number;
  addressRows: CustomerAddressRow[];
  shippingFallback: string | null;
};

type Addr = {
  key: string;
  labelType: LabelOption;
  labelCustom: string;
  addressLine: string;
  reference: string;
};

function parseLabel(dbLabel: string): {
  labelType: LabelOption;
  labelCustom: string;
} {
  const t = dbLabel.trim();
  if ((LABEL_OPTIONS as readonly string[]).includes(t)) {
    return { labelType: t as LabelOption, labelCustom: "" };
  }
  return { labelType: "Otro", labelCustom: t };
}

function newAddress(): Addr {
  return {
    key: crypto.randomUUID(),
    labelType: "Casa",
    labelCustom: "",
    addressLine: "",
    reference: "",
  };
}

function rowsToAddrs(rows: CustomerAddressRow[]): Addr[] {
  if (!rows.length) return [];
  return rows.map((r) => ({
    key: crypto.randomUUID(),
    ...parseLabel(r.label),
    addressLine: (r.address_line ?? "").trim(),
    reference: (r.reference ?? "").trim(),
  }));
}

function initialAddressesFromProps(
  addressRows: CustomerAddressRow[],
  shippingFallback: string | null,
): Addr[] {
  const fromDb = rowsToAddrs(addressRows);
  if (fromDb.length) return fromDb;
  const ship = shippingFallback?.trim();
  if (ship) {
    const parts = ship.split(/\n\n+/);
    return [
      {
        key: crypto.randomUUID(),
        labelType: "Casa" as const,
        labelCustom: "",
        addressLine: (parts[0] ?? "").trim(),
        reference: parts.slice(1).join("\n\n").trim(),
      },
    ];
  }
  return [newAddress()];
}

function persistedLabel(a: Addr): string {
  if (a.labelType === "Otro") {
    return a.labelCustom.trim() || "Otro";
  }
  return a.labelType;
}

/** Encabezado y aviso de error que comparten crear y editar. */
export function CustomerFormHeader({
  title,
  subtitle,
  backHref,
  backLabel,
  error,
}: {
  title: string;
  subtitle?: string;
  backHref: string;
  backLabel: string;
  error?: string | null;
}) {
  return (
    <>
      <Link
        href={backHref}
        className={`-ml-1 mb-2 inline-flex min-h-9 max-w-full items-center gap-1 text-[15px] transition-colors hover:text-zinc-900 dark:hover:text-zinc-100 ${mutedClass}`}
      >
        <ChevronLeft className="size-4 shrink-0" strokeWidth={1.75} aria-hidden />
        <span className="truncate">{backLabel}</span>
      </Link>
      <AdminModuleHeader title={title} subtitle={subtitle} />
      {error ? (
        <p
          role="alert"
          className="mt-4 text-[15px] text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)]"
        >
          {error}
        </p>
      ) : null}
    </>
  );
}

function FormSection({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-x-12 gap-y-5 border-b border-zinc-200 py-8 lg:grid-cols-[15rem_minmax(0,1fr)] dark:border-zinc-800">
      <div>
        <h2 className="text-[17px] font-medium text-zinc-900 dark:text-zinc-100">
          {title}
        </h2>
        {hint ? (
          <p className={`mt-1 text-sm leading-relaxed ${mutedClass}`}>{hint}</p>
        ) : null}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

function Field({
  label,
  required,
  className,
  children,
}: {
  label: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`block min-w-0 ${className ?? ""}`}>
      <span className={labelClass}>
        {label}
        {required ? (
          <span className={mutedClass}> (obligatorio)</span>
        ) : null}
      </span>
      {children}
    </label>
  );
}

/** Formulario de cliente: crea si no recibe `initial`, edita si lo recibe. */
export function CustomerForm({
  initial,
  returnTo,
}: {
  initial?: CustomerFormInitial;
  returnTo?: string;
}) {
  const kindGroup = useId();
  const [name, setName] = useState(initial?.name ?? "");
  const [documentId, setDocumentId] = useState(initial?.documentId ?? "");
  const [documentType, setDocumentType] = useState<"cc" | "nit">(
    initial?.documentType ?? "cc",
  );
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [requiresElectronicInvoice, setRequiresElectronicInvoice] = useState(
    initial?.requiresElectronicInvoice ?? false,
  );
  const [customerKind, setCustomerKind] = useState<"retail" | "wholesale">(
    initial?.customerKind === "wholesale" ? "wholesale" : "retail",
  );
  const [wholesalePct, setWholesalePct] = useState(() =>
    initial ? clampWholesaleDiscountPercent(initial.wholesaleDiscountPercent) : 10,
  );
  const [addresses, setAddresses] = useState<Addr[]>(() =>
    initialAddressesFromProps(
      initial?.addressRows ?? [],
      initial?.shippingFallback ?? null,
    ),
  );

  const payload = useMemo(
    () =>
      JSON.stringify(
        addresses.map((a) => ({
          label: persistedLabel(a),
          address_line: a.addressLine,
          reference: a.reference,
        })),
      ),
    [addresses],
  );

  const isWholesale = customerKind === "wholesale";
  const missing: string[] = [];
  if (!name.trim()) missing.push("el nombre");
  if (isWholesale) {
    if (!documentId.trim()) {
      missing.push(documentType === "nit" ? "el NIT" : "la cédula");
    }
    if (!phone.trim()) missing.push("el WhatsApp");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      missing.push("un correo válido");
    }
  }

  function updateAddr(i: number, patch: Partial<Addr>) {
    setAddresses((prev) =>
      prev.map((a, j) => (j === i ? { ...a, ...patch } : a)),
    );
  }

  return (
    <form
      action={initial ? updateStoreCustomer : createStoreCustomer}
      className="mt-4 max-w-4xl pb-8"
    >
      {initial ? (
        <input type="hidden" name="customer_id" value={initial.customerId} readOnly />
      ) : null}
      {returnTo ? <input type="hidden" name="return_to" value={returnTo} /> : null}
      <input type="hidden" name="customer_kind" value={customerKind} readOnly />
      <input
        type="hidden"
        name="wholesale_discount_percent"
        value={isWholesale ? wholesalePct : 0}
        readOnly
      />
      <input type="hidden" name="addresses_payload" value={payload} readOnly />

      <FormSection
        title="Tipo de cliente"
        hint="El mayorista compra con descuento y necesita documento, WhatsApp y correo."
      >
        <div className="flex flex-wrap gap-x-8 gap-y-1">
          {(
            [
              ["retail", "Minorista"],
              ["wholesale", "Mayorista"],
            ] as const
          ).map(([value, label]) => (
            <label
              key={value}
              className="flex min-h-11 cursor-pointer items-center gap-2.5 text-[15px] text-zinc-900 dark:text-zinc-100"
            >
              <input
                type="radio"
                name={kindGroup}
                value={value}
                checked={customerKind === value}
                onChange={() => {
                  setCustomerKind(value);
                  if (value === "wholesale") setDocumentType("nit");
                }}
                className={choiceClass}
              />
              {label}
            </label>
          ))}
        </div>
        {isWholesale ? (
          <div className="mt-4">
            <Field label="Descuento" className="max-w-40">
              <span className="relative block">
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  value={wholesalePct}
                  onChange={(e) =>
                    setWholesalePct(
                      Math.max(
                        0,
                        Math.min(100, Math.floor(Number(e.target.value) || 0)),
                      ),
                    )
                  }
                  className={`${inputClass} pr-9`}
                />
                <span
                  className={`pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-[15px] ${mutedClass}`}
                  aria-hidden
                >
                  %
                </span>
              </span>
            </Field>
            <p className={`mt-2 text-sm ${mutedClass}`}>
              Se aplica al precio de catálogo en la tienda en línea y en las facturas.
            </p>
          </div>
        ) : null}
      </FormSection>

      <FormSection title="Datos">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Nombre completo" required className="sm:col-span-2">
            <input
              name="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. María López"
              autoComplete="name"
              className={inputClass}
            />
          </Field>
          <Field label="Tipo de documento">
            <select
              name="document_type"
              value={documentType}
              onChange={(e) =>
                setDocumentType(e.target.value === "nit" ? "nit" : "cc")
              }
              className={inputClass}
            >
              <option value="cc">Cédula</option>
              <option value="nit">NIT</option>
            </select>
          </Field>
          <Field
            label={`Número de ${documentType === "nit" ? "NIT" : "cédula"}`}
            required={isWholesale}
          >
            <input
              name="document_id"
              value={documentId}
              onChange={(e) => setDocumentId(e.target.value)}
              placeholder={
                documentType === "nit" ? "Ej. 900123456-7" : "Ej. 1234567890"
              }
              required={isWholesale}
              autoComplete="off"
              className={inputClass}
            />
          </Field>
          <Field label="WhatsApp" required={isWholesale}>
            <input
              name="phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Ej. 312 000 0000"
              inputMode="tel"
              autoComplete="tel"
              required={isWholesale}
              className={inputClass}
            />
          </Field>
          <Field label="Correo electrónico" required={isWholesale}>
            <input
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Ej. maria@ejemplo.com"
              autoComplete="email"
              required={isWholesale}
              className={inputClass}
            />
          </Field>
          <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-[15px] text-zinc-900 sm:col-span-2 dark:text-zinc-100">
            <input
              type="checkbox"
              name="requires_electronic_invoice"
              checked={requiresElectronicInvoice}
              onChange={(e) => setRequiresElectronicInvoice(e.target.checked)}
              className={choiceClass}
            />
            Necesita factura electrónica
          </label>
        </div>
      </FormSection>

      <FormSection
        title="Direcciones"
        hint="Son opcionales. En cada pedido con envío podrás elegir a cuál enviar."
      >
        <div className="space-y-8">
          {addresses.map((a, i) => (
            <fieldset key={a.key} className="min-w-0">
              <legend className="sr-only">Dirección {i + 1}</legend>
              {addresses.length > 1 ? (
                <div className="mb-3 flex items-center justify-between gap-3">
                  <p
                    className="text-[15px] font-medium text-zinc-900 dark:text-zinc-100"
                    aria-hidden
                  >
                    Dirección {i + 1}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setAddresses((prev) => prev.filter((_, j) => j !== i))
                    }
                    className={`${textButtonClass} text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)]`}
                    aria-label={`Quitar dirección ${i + 1}`}
                  >
                    Quitar
                  </button>
                </div>
              ) : null}
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Lugar">
                  <select
                    value={a.labelType}
                    onChange={(e) => {
                      const v = e.target.value as LabelOption;
                      updateAddr(i, {
                        labelType: v,
                        labelCustom: v === "Otro" ? a.labelCustom : "",
                      });
                    }}
                    className={inputClass}
                  >
                    {LABEL_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </Field>
                {a.labelType === "Otro" ? (
                  <Field label="¿Cuál?">
                    <input
                      value={a.labelCustom}
                      onChange={(e) =>
                        updateAddr(i, { labelCustom: e.target.value })
                      }
                      placeholder="Ej. Bodega"
                      className={inputClass}
                    />
                  </Field>
                ) : null}
                <Field label="Dirección completa" className="sm:col-span-2">
                  <textarea
                    value={a.addressLine}
                    onChange={(e) =>
                      updateAddr(i, { addressLine: e.target.value })
                    }
                    rows={2}
                    placeholder="Ej. Cra 10 # 20-30, apto 502, barrio Centro"
                    className={textareaClass}
                  />
                </Field>
                <Field label="Punto de referencia" className="sm:col-span-2">
                  <textarea
                    value={a.reference}
                    onChange={(e) =>
                      updateAddr(i, { reference: e.target.value })
                    }
                    rows={2}
                    placeholder="Ej. Frente al parque, casa blanca de portón negro"
                    className={textareaClass}
                  />
                </Field>
              </div>
            </fieldset>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setAddresses((prev) => [...prev, newAddress()])}
          className={`${textButtonClass} mt-3 text-[var(--admin-coral-hover)] dark:text-[#b79cf6]`}
        >
          Añadir otra dirección
        </button>
      </FormSection>

      <div className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center lg:pl-[18rem]">
        <AdminFormSubmitButton
          pendingLabel={initial ? "Guardando…" : "Creando…"}
          disabled={missing.length > 0}
          className="h-12 rounded-lg bg-[var(--admin-coral)] px-6 text-[15px] font-medium text-white transition-colors hover:bg-[var(--admin-coral-hover)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {initial ? "Guardar cambios" : "Crear cliente"}
        </AdminFormSubmitButton>
        <Link
          href={
            initial
              ? `/admin/customers/${initial.customerId}`
              : (returnTo ?? "/admin/customers")
          }
          className="inline-flex h-12 items-center justify-center rounded-lg border border-zinc-300 bg-white px-5 text-[15px] font-medium text-zinc-900 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-transparent dark:text-zinc-100 dark:hover:bg-zinc-800"
        >
          Cancelar
        </Link>
        {missing.length > 0 ? (
          <p className={`text-sm ${mutedClass}`} role="status">
            Falta {new Intl.ListFormat("es", { type: "conjunction" }).format(missing)}.
          </p>
        ) : null}
      </div>
    </form>
  );
}
