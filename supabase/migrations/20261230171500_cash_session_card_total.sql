-- El cierre de caja guarda el datáfono aparte de la transferencia.
-- null = cierre anterior a este cambio (el datáfono quedó dentro de sales_transfer_cents).
alter table public.cash_register_sessions
  add column if not exists sales_card_cents integer;

comment on column public.cash_register_sessions.sales_card_cents is
  'Cobros por datáfono del turno. null en cierres anteriores a separarlo de sales_transfer_cents.';
