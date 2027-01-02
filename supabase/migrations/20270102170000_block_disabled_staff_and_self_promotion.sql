-- 1. Nadie se da permisos a sí mismo.
-- `profiles_update_team` deja que cada quien edite su fila (nombre, avatar), pero también
-- le dejaba cambiar `is_platform_operator`, `tenant_id` o su rol desde la API.
create or replace function public.profiles_guard_privileges()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_manages boolean;
begin
  -- El servidor (service_role) y las migraciones sí pueden.
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;

  if new.id is distinct from old.id
    or new.tenant_id is distinct from old.tenant_id
    or new.role is distinct from old.role
    or new.is_platform_operator is distinct from old.is_platform_operator
  then
    raise exception 'profiles: not allowed' using errcode = '42501';
  end if;

  if new.job_role is distinct from old.job_role
    or new.permissions is distinct from old.permissions
    or new.is_active is distinct from old.is_active
  then
    select public.is_platform_operator() or exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and p.is_active
        and (
          p.job_role in ('owner', 'admin')
          or p.permissions ->> 'colaboradores_gestionar' = 'true'
        )
    ) into v_manages;
    if not v_manages then
      raise exception 'profiles: not allowed' using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_guard_privileges on public.profiles;
create trigger profiles_guard_privileges
  before update on public.profiles
  for each row execute function public.profiles_guard_privileges();

-- 2. Apagar un usuario o suspender una cuenta corta el acceso a los datos.
-- Sin cuenta vigente, las políticas de aislamiento no dejan pasar ninguna fila.
create or replace function public.current_staff_tenant_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select case
    when public.is_platform_operator() then
      coalesce(
        (
          select t.id
          from public.tenants t
          where t.id = public.request_acting_tenant_id()
            and t.kind = 'customer'
            and t.status in ('active', 'trial')
          limit 1
        ),
        (
          select p.tenant_id
          from public.profiles p
          where p.id = (select auth.uid())
          limit 1
        )
      )
    else
      (
        select p.tenant_id
        from public.profiles p
        join public.tenants t on t.id = p.tenant_id
        where p.id = (select auth.uid())
          and p.is_active
          and t.status <> 'suspended'
        limit 1
      )
  end;
$$;

create or replace function public.is_platform_operator()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.is_platform_operator
      and p.is_active
  );
$$;
