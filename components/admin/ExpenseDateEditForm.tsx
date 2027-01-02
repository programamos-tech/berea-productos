"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { updateStoreExpenseDate } from "@/app/actions/admin/expenses";
import {
  AdminDateInput,
  productLabelClass as labelClass,
} from "@/components/admin/product-form-primitives";

type Props = {
  expenseId: string;
  initialDate: string;
  canEdit: boolean;
  /** Sin label propio (p. ej. sidebar del detalle). */
  compact?: boolean;
};

export function ExpenseDateEditForm({
  expenseId,
  initialDate,
  canEdit,
  compact = false,
}: Props) {
  const router = useRouter();
  const [date, setDate] = useState(initialDate);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  if (!canEdit) {
    return (
      <p className="text-sm font-medium tabular-nums text-zinc-900 dark:text-zinc-100">
        {initialDate}
      </p>
    );
  }

  const dirty = date !== initialDate;

  return (
    <form
      className={compact ? "space-y-2" : "space-y-3"}
      onSubmit={async (e) => {
        e.preventDefault();
        if (!dirty) return;
        setPending(true);
        setError(null);
        setSaved(false);
        const res = await updateStoreExpenseDate(expenseId, date);
        setPending(false);
        if (!res.ok) {
          if (res.error === "cancelled") {
            setError("No se puede cambiar la fecha de un gasto anulado.");
          } else if (res.error === "forbidden") {
            setError("No tienes permiso para editar gastos.");
          } else {
            setError("No se pudo guardar la fecha. Intenta de nuevo.");
          }
          return;
        }
        setSaved(true);
        router.refresh();
      }}
    >
      {compact ? null : (
        <>
          <label className={labelClass}>Fecha del gasto</label>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Elige el día del gasto con el calendario.
          </p>
        </>
      )}
      <AdminDateInput
        name="expense_date"
        required
        value={date}
        onChange={(v) => {
          setDate(v);
          setSaved(false);
          setError(null);
        }}
      />
      {error ? <p className="text-sm text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)]">{error}</p> : null}
      {saved && !dirty ? (
        <p className="text-sm text-[var(--admin-profit)] dark:text-[var(--admin-profit-dark)]">Fecha actualizada.</p>
      ) : null}
      {dirty ? (
        <button
          type="submit"
          disabled={pending}
          className="inline-flex border border-zinc-300 bg-white font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-800 h-11 items-center justify-center rounded-lg px-4 text-[15px] transition-colors"
        >
          {pending ? "Guardando…" : "Guardar fecha"}
        </button>
      ) : null}
    </form>
  );
}
