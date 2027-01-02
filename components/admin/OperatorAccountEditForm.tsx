"use client";

import Link from "next/link";
import { startTransition, useActionState } from "react";
import { updateCustomerAccountInfo } from "@/app/actions/admin/platform-accounts";
import {
  panelErrorTextClass,
  panelInputClass,
  panelLabelClass,
  panelMutedClass,
  panelPrimaryBtnClass,
  panelRowClass,
  panelSecondaryBtnClass,
  panelStrongClass,
} from "@/lib/panel-styles";

export type AccountEditValues = {
  tenantId: string;
  holder_name: string;
  holder_email: string;
  whatsapp: string;
  phone: string;
  trade_name: string;
  legal_name: string;
  tax_nit: string;
  tax_regime: string;
  city: string;
  address: string;
  business_email: string;
};

type FieldName = Exclude<keyof AccountEditValues, "tenantId">;

const GROUPS: { title: string; fields: [FieldName, string, string?][] }[] = [
  {
    title: "Titular",
    fields: [
      ["holder_name", "Nombre"],
      ["holder_email", "Correo para entrar y recibir avisos", "email"],
      ["whatsapp", "WhatsApp", "tel"],
      ["phone", "Teléfono", "tel"],
    ],
  },
  {
    title: "Negocio",
    fields: [
      ["trade_name", "Nombre comercial"],
      ["legal_name", "Razón social"],
      ["tax_nit", "NIT"],
      ["tax_regime", "Régimen"],
      ["city", "Ciudad"],
      ["address", "Dirección"],
      ["business_email", "Correo del negocio", "email"],
    ],
  },
];
const REQUIRED: FieldName[] = ["holder_name", "trade_name"];

export function OperatorAccountEditForm({ values }: { values: AccountEditValues }) {
  const [state, dispatch, pending] = useActionState(updateCustomerAccountInfo, {
    error: null,
  });
  return (
    <form
      className={`grid pt-6 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start lg:gap-10 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-14 ${panelRowClass}`}
      action={dispatch}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => dispatch(data));
      }}
    >
      <input type="hidden" name="tenant_id" value={values.tenantId} />
      <div className="min-w-0 space-y-8">
        {GROUPS.map((group) => (
          <section key={group.title}>
            <h2 className={`mb-4 text-heading font-medium ${panelStrongClass}`}>{group.title}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {group.fields.map(([name, label, type]) => (
                <label key={name} className="block min-w-0">
                  <span className={panelLabelClass}>{label}</span>
                  <input
                    name={name}
                    type={type ?? "text"}
                    required={REQUIRED.includes(name)}
                    defaultValue={values[name]}
                    className={panelInputClass}
                  />
                </label>
              ))}
            </div>
          </section>
        ))}
      </div>
      <aside className={`mt-6 min-w-0 pt-6 lg:sticky lg:top-24 lg:mt-0 lg:border-t-0 lg:pt-0 ${panelRowClass}`}>
        <p className={`text-body ${panelMutedClass}`}>
          Si cambias el correo del titular, desde ahora entra al panel con el nuevo.
        </p>
        {state.error ? (
          <p role="alert" className={`mt-4 text-body ${panelErrorTextClass}`}>
            {state.error}
          </p>
        ) : null}
        <button type="submit" disabled={pending} className={`${panelPrimaryBtnClass} mt-5 h-12 w-full`}>
          {pending ? "Guardando…" : "Guardar cambios"}
        </button>
        <Link href={`/admin/cuentas/${values.tenantId}`} className={`${panelSecondaryBtnClass} mt-2 w-full`}>
          Cancelar
        </Link>
      </aside>
    </form>
  );
}
