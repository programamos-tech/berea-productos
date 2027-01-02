-- Administración de Berea: mensualidades, avisos de pago, soportes e historial por cuenta.
-- Las tablas no tienen políticas: solo las usa el servidor, después de comprobar que
-- quien entra es operador de Berea.

create table public.platform_plans (
  tenant_id uuid primary key references public.tenants (id) on delete cascade,
  amount_cents bigint not null check (amount_cents > 0),
  billing_day smallint not null check (billing_day between 1 and 31),
  first_period date not null check (extract(day from first_period) = 1),
  auto_reminders boolean not null default true,
  paused boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.platform_charges (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  period date not null check (extract(day from period) = 1),
  amount_cents bigint not null check (amount_cents > 0),
  due_date date not null,
  paid_on date,
  payment_method text check (payment_method in ('transfer', 'cash', 'other')),
  payment_note text,
  voided_at timestamptz,
  void_reason text,
  created_at timestamptz not null default now(),
  unique (tenant_id, period),
  check (paid_on is null or voided_at is null)
);
create index platform_charges_due_idx on public.platform_charges (due_date)
  where paid_on is null and voided_at is null;

create table public.platform_reminders (
  id uuid primary key default gen_random_uuid(),
  charge_id uuid not null references public.platform_charges (id) on delete cascade,
  channel text not null check (channel in ('email', 'whatsapp')),
  stage text not null check (stage in ('before', 'due', 'overdue', 'manual')),
  sent_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index platform_reminders_charge_idx on public.platform_reminders (charge_id, created_at desc);
-- Un aviso automático de cada tipo por cobro, aunque la tarea corra dos veces.
create unique index platform_reminders_auto_once
  on public.platform_reminders (charge_id, channel, stage) where stage <> 'manual';

create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  title text not null check (btrim(title) <> ''),
  detail text,
  contact_name text,
  priority text not null default 'normal' check (priority in ('normal', 'high')),
  status text not null default 'open' check (status in ('open', 'waiting', 'done')),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  closed_at timestamptz
);
create index support_tickets_tenant_idx on public.support_tickets (tenant_id, created_at desc);
create index support_tickets_open_idx on public.support_tickets (created_at) where status <> 'done';

create table public.support_notes (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets (id) on delete cascade,
  body text not null check (btrim(body) <> ''),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index support_notes_ticket_idx on public.support_notes (ticket_id, created_at);

create table public.platform_events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  summary text not null,
  actor_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index platform_events_tenant_idx on public.platform_events (tenant_id, created_at desc);

alter table public.platform_plans enable row level security;
alter table public.platform_charges enable row level security;
alter table public.platform_reminders enable row level security;
alter table public.support_tickets enable row level security;
alter table public.support_notes enable row level security;
alter table public.platform_events enable row level security;
revoke all on public.platform_plans, public.platform_charges, public.platform_reminders,
  public.support_tickets, public.support_notes, public.platform_events
  from anon, authenticated;
grant all on public.platform_plans, public.platform_charges, public.platform_reminders,
  public.support_tickets, public.support_notes, public.platform_events
  to service_role;

-- Crea los cobros que falten hasta `p_until`. Si el mes es más corto que el día de
-- cobro, vence el último día del mes. Se puede llamar las veces que sea.
create or replace function public.ensure_platform_charges(p_until date)
returns integer
language sql
security definer
set search_path = public
as $$
  with due as (
    select
      pl.tenant_id,
      m::date as period,
      pl.amount_cents,
      least(
        m::date + (pl.billing_day - 1),
        (m + interval '1 month' - interval '1 day')::date
      ) as due_date
    from public.platform_plans pl
    join public.tenants t on t.id = pl.tenant_id and t.status <> 'suspended'
    cross join lateral generate_series(
      pl.first_period::timestamp,
      date_trunc('month', p_until::timestamp),
      interval '1 month'
    ) m
    where not pl.paused
  ), ins as (
    insert into public.platform_charges (tenant_id, period, amount_cents, due_date)
    select tenant_id, period, amount_cents, due_date from due where due_date <= p_until
    on conflict (tenant_id, period) do nothing
    returning 1
  )
  select count(*)::integer from ins;
$$;

-- Cómo va cada cuenta, en una sola consulta.
create or replace function public.platform_account_activity()
returns table (
  tenant_id uuid,
  sales_30d bigint,
  sales_total_30d bigint,
  last_sale_at timestamptz,
  active_users bigint,
  last_sign_in_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    t.id,
    (select count(*) from public.orders o
      where o.tenant_id = t.id and o.created_at > now() - interval '30 days'
        and o.status <> 'cancelled'),
    (select coalesce(sum(o.total_cents), 0)::bigint from public.orders o
      where o.tenant_id = t.id and o.created_at > now() - interval '30 days'
        and o.status <> 'cancelled'),
    (select max(o.created_at) from public.orders o where o.tenant_id = t.id),
    (select count(*) from public.profiles p
      where p.tenant_id = t.id and p.is_active and not p.is_platform_operator),
    (select max(u.last_sign_in_at) from public.profiles p
      join auth.users u on u.id = p.id
      where p.tenant_id = t.id and not p.is_platform_operator)
  from public.tenants t
  where t.kind = 'customer';
$$;

-- Aviso dentro del panel: solo lo ve quien es propietario de la cuenta que debe.
create or replace function public.account_payment_notice(p_today date)
returns table (amount_cents bigint, due_date date, charges bigint)
language sql
stable
security definer
set search_path = public
as $$
  select sum(c.amount_cents)::bigint, min(c.due_date), count(*)
  from public.platform_charges c
  join public.profiles p
    on p.id = (select auth.uid())
    and p.tenant_id = c.tenant_id
    and p.is_active
    and p.job_role = 'owner'
    and not p.is_platform_operator
  where c.paid_on is null
    and c.voided_at is null
    and c.due_date <= p_today + 5
  having count(*) > 0;
$$;

revoke all on function public.ensure_platform_charges(date) from public, anon, authenticated;
revoke all on function public.platform_account_activity() from public, anon, authenticated;
revoke all on function public.account_payment_notice(date) from public, anon;
grant execute on function public.ensure_platform_charges(date) to service_role;
grant execute on function public.platform_account_activity() to service_role;
grant execute on function public.account_payment_notice(date) to authenticated, service_role;
