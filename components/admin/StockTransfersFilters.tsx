"use client";

import { adminFilterInputClass, adminFilterLabelClass } from "@/lib/admin-ui";

type Props = {
  q: string;
  status: string;
};

export function StockTransfersFilters({ q, status }: Props) {
  return (
    <form
      action="/admin/traslados"
      className="grid grid-cols-[minmax(0,1fr)_9.5rem] gap-2 sm:grid-cols-[minmax(0,1fr)_13rem] sm:gap-3"
    >
      <div className="min-w-0">
        <label htmlFor="traslados-q" className={`${adminFilterLabelClass} max-sm:sr-only`}>
          Buscar
        </label>
        <input
          id="traslados-q"
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Sucursal o código"
          enterKeyHint="search"
          autoComplete="off"
          className={adminFilterInputClass}
        />
      </div>
      <div className="min-w-0">
        <label htmlFor="traslados-status" className={`${adminFilterLabelClass} max-sm:sr-only`}>
          Estado
        </label>
        <select
          id="traslados-status"
          name="status"
          defaultValue={status}
          onChange={(event) => event.currentTarget.form?.requestSubmit()}
          className={adminFilterInputClass}
        >
          <option value="all">Todos</option>
          <option value="in_transit">En camino</option>
          <option value="received">Recibidos</option>
          <option value="cancelled">Anulados</option>
        </select>
      </div>
    </form>
  );
}
