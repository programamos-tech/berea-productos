-- Gasto olvidado en un cierre ya hecho.
-- No reabre la caja ni reescribe el efectivo contado.

alter table public.store_expenses
  add column if not exists recorded_after_close boolean not null default false,
  add column if not exists after_close_reason text,
  add column if not exists after_close_by uuid references public.profiles (id),
  add column if not exists after_close_at timestamptz;

alter table public.store_expenses
  drop constraint if exists store_expenses_after_close_check;

alter table public.store_expenses
  add constraint store_expenses_after_close_check
  check (
    recorded_after_close = false
    or (
      after_close_reason is not null
      and char_length(btrim(after_close_reason)) >= 12
      and after_close_by is not null
      and after_close_at is not null
      and cash_register_session_id is not null
      and expense_scope = 'diario'
      and amount_cents > 0
      and amount_cents <= 20000000
    )
  );

comment on column public.store_expenses.recorded_after_close is
  'Anotado después de cerrar la caja. El conteo y el esperado de esa noche no se reescriben.';

create index if not exists store_expenses_after_close_session_idx
  on public.store_expenses (cash_register_session_id)
  where recorded_after_close;

create or replace function public.store_expenses_guard_after_close()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_role text;
  v_day date;
  v_register uuid;
  v_status text;
  v_later boolean;
begin
  if tg_op = 'INSERT' and new.recorded_after_close is true then
    select p.job_role into v_role
    from public.profiles p
    where p.id = auth.uid();

    if v_role is distinct from 'owner' and v_role is distinct from 'admin' then
      raise exception 'solo un administrador puede anotar un gasto despues del cierre';
    end if;

    if new.after_close_by is distinct from auth.uid() then
      raise exception 'el gasto posterior queda a nombre de quien lo anota';
    end if;

    if new.after_close_reason is null
       or char_length(btrim(new.after_close_reason)) < 12 then
      raise exception 'falta el motivo';
    end if;

    if new.expense_scope is distinct from 'diario' then
      raise exception 'el gasto posterior es de la caja del dia';
    end if;

    select s.business_day, s.cash_register_id, s.status
      into v_day, v_register, v_status
    from public.cash_register_sessions s
    where s.id = new.cash_register_session_id;

    if v_status is distinct from 'closed' then
      raise exception 'la caja no esta cerrada';
    end if;

    if new.expense_date is distinct from v_day then
      raise exception 'la fecha tiene que ser la del cierre';
    end if;

    select exists (
      select 1
      from public.cash_register_sessions later
      where later.status = 'closed'
        and later.business_day > v_day
        and later.cash_register_id is not distinct from v_register
    ) into v_later;

    if v_later then
      raise exception 'este cierre ya quedo sellado';
    end if;

    if new.after_close_at is null then
      new.after_close_at := now();
    end if;
  elsif tg_op = 'INSERT' then
    new.recorded_after_close := false;
    new.after_close_reason := null;
    new.after_close_by := null;
    new.after_close_at := null;
  elsif tg_op = 'UPDATE' then
    if old.recorded_after_close is true then
      if new.recorded_after_close is distinct from old.recorded_after_close
         or new.concept is distinct from old.concept
         or new.amount_cents is distinct from old.amount_cents
         or new.payment_method is distinct from old.payment_method
         or new.expense_date is distinct from old.expense_date
         or new.expense_kind is distinct from old.expense_kind
         or new.expense_scope is distinct from old.expense_scope
         or new.category is distinct from old.category
         or new.cash_register_session_id is distinct from old.cash_register_session_id
         or new.after_close_reason is distinct from old.after_close_reason
         or new.after_close_by is distinct from old.after_close_by
         or new.after_close_at is distinct from old.after_close_at
         or new.notes is distinct from old.notes
      then
        raise exception 'un gasto posterior al cierre no se edita';
      end if;

      if new.is_cancelled is true and old.is_cancelled is distinct from true then
        select p.job_role into v_role
        from public.profiles p
        where p.id = auth.uid();

        if v_role is distinct from 'owner' and v_role is distinct from 'admin' then
          raise exception 'solo un administrador puede anular un gasto posterior al cierre';
        end if;

        if new.cancellation_reason is null
           or char_length(btrim(new.cancellation_reason)) < 8 then
          raise exception 'falta el motivo de anulacion';
        end if;
      end if;
    elsif new.recorded_after_close is true then
      raise exception 'no se puede marcar un gasto ya existente como posterior';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists store_expenses_guard_after_close on public.store_expenses;

create trigger store_expenses_guard_after_close
before insert or update on public.store_expenses
for each row
execute function public.store_expenses_guard_after_close();

create or replace function public.store_expenses_block_after_close_delete()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if old.recorded_after_close is true then
    raise exception 'un gasto posterior al cierre no se borra; se anula con motivo';
  end if;
  return old;
end;
$$;

drop trigger if exists store_expenses_block_after_close_delete on public.store_expenses;

create trigger store_expenses_block_after_close_delete
before delete on public.store_expenses
for each row
execute function public.store_expenses_block_after_close_delete();

alter table public.admin_activity_log
  drop constraint if exists admin_activity_log_action_type_check;

alter table public.admin_activity_log
  add constraint admin_activity_log_action_type_check
  check (
    action_type in (
      'customer_created',
      'customer_updated',
      'product_created',
      'product_updated',
      'stock_adjusted',
      'stock_transferred',
      'sale_created',
      'sale_cancelled',
      'credit_payment',
      'credit_payment_cancelled',
      'cash_session_opened',
      'cash_session_closed',
      'cash_session_late_expense'
    )
  );
