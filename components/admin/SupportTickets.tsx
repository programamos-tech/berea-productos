"use client";

import { ChevronRight } from "lucide-react";
import { startTransition, useActionState, useEffect, useState } from "react";
import {
  createSupportTicketAction,
  updateSupportTicketAction,
} from "@/app/actions/admin/platform-support";
import { PanelModal } from "@/components/admin/PanelModal";
import { StatusDot, type StatusDotTone } from "@/components/admin/StatusDot";
import { dayAndAge } from "@/lib/day-age";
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
  panelThClass,
} from "@/lib/panel-styles";
import type { SupportStatus, SupportTicket } from "@/lib/platform-data";
import {
  platformCellClass,
  platformRowClass,
  platformTableClass,
  platformTheadClass,
} from "@/lib/platform-table";

export type SupportAccount = { id: string; name: string };

const STATUS: Record<SupportStatus, { tone: StatusDotTone; label: string }> = {
  open: { tone: "amber", label: "Abierto" },
  waiting: { tone: "gray", label: "En espera" },
  done: { tone: "green", label: "Resuelto" },
};

function NewTicketModal({
  accounts,
  onClose,
}: {
  accounts: SupportAccount[];
  onClose: () => void;
}) {
  const [tenantId, setTenantId] = useState("");
  const [title, setTitle] = useState("");
  const [high, setHigh] = useState(false);
  const [state, dispatch, pending] = useActionState(createSupportTicketAction, {
    error: null,
    saved: 0,
  });
  useEffect(() => {
    if (state.saved > 0) onClose();
  }, [state.saved, onClose]);
  const canSubmit = Boolean(tenantId) && title.trim().length > 0 && !pending;

  return (
    <PanelModal title="Nuevo soporte" onClose={pending ? () => {} : onClose}>
      <form
        action={dispatch}
        onSubmit={(event) => {
          event.preventDefault();
          if (!canSubmit) return;
          const data = new FormData(event.currentTarget);
          startTransition(() => dispatch(data));
        }}
      >
        <input type="hidden" name="priority" value={high ? "high" : "normal"} />
        <label className="mb-4 block">
          <span className={panelLabelClass}>Cuenta</span>
          <select
            name="tenant_id"
            value={tenantId}
            onChange={(event) => setTenantId(event.target.value)}
            className={panelInputClass}
          >
            {tenantId ? null : <option value="">Elige la cuenta</option>}
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={panelLabelClass}>¿Qué necesitan?</span>
          <input
            name="title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            autoComplete="off"
            placeholder="Ej. No imprime la factura"
            className={panelInputClass}
          />
        </label>
        <label className="mt-4 block">
          <span className={panelLabelClass}>Detalle (opcional)</span>
          <textarea name="detail" rows={3} className={panelTextareaClass} />
        </label>
        <label className="mt-4 block">
          <span className={panelLabelClass}>¿Quién escribió? (opcional)</span>
          <input name="contact_name" autoComplete="off" className={panelInputClass} />
        </label>
        <label className={`mt-4 flex min-h-11 items-center gap-3 text-body ${panelStrongClass}`}>
          <input
            type="checkbox"
            checked={high}
            onChange={(event) => setHigh(event.target.checked)}
            className="size-5 accent-[var(--admin-coral)]"
          />
          Es urgente: no pueden trabajar
        </label>
        {state.error ? (
          <p role="alert" className={`mt-2 text-body ${panelErrorTextClass}`}>
            {state.error}
          </p>
        ) : null}
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={onClose}
            className={`${panelSecondaryBtnClass} px-4`}
          >
            Cancelar
          </button>
          <button type="submit" disabled={!canSubmit} className={`${panelPrimaryBtnClass} h-11 flex-1`}>
            {pending ? "Guardando…" : "Crear soporte"}
          </button>
        </div>
      </form>
    </PanelModal>
  );
}

function TicketModal({
  ticket,
  accountName,
  today,
  onClose,
}: {
  ticket: SupportTicket;
  accountName: string;
  today: string;
  onClose: () => void;
}) {
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<SupportStatus>(ticket.status);
  const [state, dispatch, pending] = useActionState(updateSupportTicketAction, {
    error: null,
    saved: 0,
  });
  useEffect(() => {
    if (state.saved > 0) onClose();
  }, [state.saved, onClose]);
  const canSubmit = (note.trim().length > 0 || status !== ticket.status) && !pending;

  return (
    <PanelModal
      title={ticket.title}
      onClose={pending ? () => {} : onClose}
      description={
        <p className={`mt-1 text-body ${panelMutedClass}`}>
          {[accountName, ticket.contactName, dayAndAge(ticket.createdAt, today)?.day]
            .filter(Boolean)
            .join(" · ")}
        </p>
      }
    >
      {ticket.detail ? (
        <p className={`whitespace-pre-line break-words text-body ${panelStrongClass}`}>
          {ticket.detail}
        </p>
      ) : null}
      {ticket.notes.length > 0 ? (
        <ul className="mt-4">
          {ticket.notes.map((item) => (
            <li key={item.id} className={`py-3 ${panelRowClass}`}>
              <p className={`whitespace-pre-line break-words text-body ${panelStrongClass}`}>
                {item.body}
              </p>
              <p className={`mt-0.5 text-caption ${panelMutedClass}`}>
                {item.author} · {dayAndAge(item.createdAt, today)?.ago}
              </p>
            </li>
          ))}
        </ul>
      ) : null}
      <form
        className={`mt-4 pt-4 ${panelRowClass}`}
        action={dispatch}
        onSubmit={(event) => {
          event.preventDefault();
          if (!canSubmit) return;
          const data = new FormData(event.currentTarget);
          startTransition(() => dispatch(data));
        }}
      >
        <input type="hidden" name="ticket_id" value={ticket.id} />
        <label className="block">
          <span className={panelLabelClass}>Nota</span>
          <textarea
            name="note"
            rows={3}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Qué se hizo o qué falta"
            className={panelTextareaClass}
          />
        </label>
        <label className="mt-4 block">
          <span className={panelLabelClass}>Estado</span>
          <select
            name="status"
            value={status}
            onChange={(event) => setStatus(event.target.value as SupportStatus)}
            className={panelInputClass}
          >
            {(Object.keys(STATUS) as SupportStatus[]).map((id) => (
              <option key={id} value={id}>
                {STATUS[id].label}
              </option>
            ))}
          </select>
        </label>
        {state.error ? (
          <p role="alert" className={`mt-3 text-body ${panelErrorTextClass}`}>
            {state.error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={!canSubmit}
          className={`${panelPrimaryBtnClass} mt-5 h-11 w-full`}
        >
          {pending ? "Guardando…" : "Guardar"}
        </button>
      </form>
    </PanelModal>
  );
}

export function NewSupportButton({ accounts }: { accounts: SupportAccount[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={`${panelPrimaryBtnClass} h-11`}
      >
        Nuevo soporte
      </button>
      {open ? <NewTicketModal accounts={accounts} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

/** Soportes de todas las cuentas. Al tocar uno se ven sus notas y se cambia su estado. */
export function SupportTicketTable({
  tickets,
  accounts,
  today,
}: {
  tickets: SupportTicket[];
  accounts: SupportAccount[];
  today: string;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const nameById = new Map(accounts.map((account) => [account.id, account.name]));
  const current = tickets.find((ticket) => ticket.id === openId);

  return (
    <>
      <table className={platformTableClass}>
        <thead className={platformTheadClass}>
          <tr>
            <th scope="col" className={`${panelThClass} w-[24%]`}>Cuenta</th>
            <th scope="col" className={`${panelThClass} w-[42%]`}>Qué necesita</th>
            <th scope="col" className={panelThClass}>Desde</th>
            <th scope="col" className={panelThClass}>Estado</th>
            <th scope="col" className={panelThClass}>
              <span className="sr-only">Abrir</span>
            </th>
          </tr>
        </thead>
        <tbody className="max-md:block">
          {tickets.map((ticket) => {
            const { tone, label } = STATUS[ticket.status];
            const urgent = ticket.priority === "high" && ticket.status !== "done";
            return (
              <tr
                key={ticket.id}
                onClick={() => setOpenId(ticket.id)}
                className={`cursor-pointer transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-900/60 ${platformRowClass}`}
              >
                <td className={`${platformCellClass} text-body font-medium ${panelStrongClass}`}>
                  {nameById.get(ticket.tenantId)}
                  {ticket.contactName ? (
                    <span className={`block text-caption font-normal ${panelMutedClass}`}>
                      {ticket.contactName}
                    </span>
                  ) : null}
                </td>
                <td className={`${platformCellClass} max-md:order-3 max-md:col-span-2`}>
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    className={`rounded text-left text-body outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-coral)]/50 ${panelStrongClass}`}
                  >
                    {ticket.title}
                  </button>
                  {ticket.notes.length > 0 ? (
                    <span className={`line-clamp-1 text-caption ${panelMutedClass}`}>
                      {ticket.notes.at(-1)?.body}
                    </span>
                  ) : null}
                </td>
                <td className={`${platformCellClass} whitespace-nowrap text-body max-md:hidden ${panelMutedClass}`}>
                  {dayAndAge(ticket.createdAt, today)?.ago}
                </td>
                <td className={`${platformCellClass} text-body ${panelStrongClass}`}>
                  <StatusDot tone={urgent ? "red" : tone}>{urgent ? "Urgente" : label}</StatusDot>
                </td>
                <td className="align-middle max-md:hidden">
                  <ChevronRight className="ml-auto size-4 text-zinc-400" strokeWidth={1.75} aria-hidden />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {current ? (
        <TicketModal
          ticket={current}
          accountName={nameById.get(current.tenantId) ?? ""}
          today={today}
          onClose={() => setOpenId(null)}
        />
      ) : null}
    </>
  );
}
