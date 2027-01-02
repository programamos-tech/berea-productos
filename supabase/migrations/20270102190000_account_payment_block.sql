-- Cobro sin perseguir a nadie: aviso en el panel, bloqueo si no pagan y reactivación
-- automática al subir el comprobante. Berea lo confirma o lo rechaza después.

-- Días después del vencimiento en que se bloquea la cuenta. Nulo: nunca se bloquea.
alter table public.platform_plans
  add column block_after_days smallint default 3 check (block_after_days between 1 and 60);

create table public.platform_receipts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  storage_path text not null unique,
  -- Huella del archivo: el mismo comprobante no sirve dos veces.
  file_hash text not null,
  amount_cents bigint not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reject_reason text,
  uploaded_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint platform_receipts_file_key unique (tenant_id, file_hash)
);
create index platform_receipts_tenant_idx on public.platform_receipts (tenant_id, created_at desc);
alter table public.platform_receipts enable row level security;
revoke all on public.platform_receipts from anon, authenticated;
grant all on public.platform_receipts to service_role;

alter table public.platform_charges
  add column receipt_id uuid references public.platform_receipts (id) on delete set null;
create index platform_charges_receipt_idx on public.platform_charges (receipt_id)
  where receipt_id is not null;

-- Privado: se sube con un enlace firmado y se ve con otro.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'platform-receipts', 'platform-receipts', false, 15728640,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'application/pdf']
)
on conflict (id) do nothing;

-- Lo que debe la cuenta de quien pregunta. Crea de paso los cobros que ya toquen, así el
-- aviso y el bloqueo no dependen de que alguien abra el Backoffice. Los valores solo los
-- ve quien administra la cuenta.
create or replace function public.account_billing_state()
returns table (
  period date,
  amount_cents bigint,
  due_date date,
  blocks_on date,
  in_review boolean,
  reject_reason text
)
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_today date := (now() at time zone 'America/Bogota')::date;
  v_tenant uuid;
  v_role text;
begin
  select p.tenant_id, p.job_role into v_tenant, v_role
  from public.profiles p
  where p.id = (select auth.uid()) and p.is_active and not p.is_platform_operator;
  if v_tenant is null then
    return;
  end if;

  insert into public.platform_charges (tenant_id, period, amount_cents, due_date)
  select pl.tenant_id, m::date, pl.amount_cents, d.due
  from public.platform_plans pl
  join public.tenants t on t.id = pl.tenant_id and t.status <> 'suspended'
  cross join lateral generate_series(
    pl.first_period::timestamp,
    date_trunc('month', (v_today + 5)::timestamp),
    interval '1 month'
  ) m
  cross join lateral (
    select least(
      m::date + (pl.billing_day - 1),
      (m + interval '1 month' - interval '1 day')::date
    ) as due
  ) d
  where pl.tenant_id = v_tenant
    and not pl.paused
    and d.due <= v_today + 5
    and not exists (
      select 1 from public.platform_charges c
      where c.tenant_id = pl.tenant_id and c.period = m::date
    )
  on conflict on constraint platform_charges_tenant_id_period_key do nothing;

  return query
  select
    c.period,
    case when v_role in ('owner', 'admin') then c.amount_cents end,
    c.due_date,
    case when not pl.paused then c.due_date + pl.block_after_days end,
    coalesce(r.status = 'pending', false),
    case when r.status = 'rejected' and v_role in ('owner', 'admin') then r.reject_reason end
  from public.platform_charges c
  join public.platform_plans pl on pl.tenant_id = c.tenant_id
  left join public.platform_receipts r on r.id = c.receipt_id
  where c.tenant_id = v_tenant
    and c.paid_on is null
    and c.voided_at is null
    and c.due_date <= v_today + 5
  order by c.due_date;
end;
$$;

revoke all on function public.account_billing_state() from public, anon;
grant execute on function public.account_billing_state() to authenticated, service_role;

drop function if exists public.account_payment_notice(date);
