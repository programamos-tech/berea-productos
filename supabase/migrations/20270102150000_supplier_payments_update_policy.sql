-- Anular un abono a un proveedor actualiza la fila, pero la tabla no tenía política de
-- UPDATE: la actualización afectaba 0 filas sin dar error y el saldo no cambiaba.
-- El aislamiento por cuenta y sucursal lo siguen dando las políticas restrictivas.
drop policy if exists supplier_invoice_payments_update_admin on public.supplier_invoice_payments;
create policy supplier_invoice_payments_update_admin
  on public.supplier_invoice_payments
  for update
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid())))
  with check (exists (select 1 from public.profiles p where p.id = (select auth.uid())));
