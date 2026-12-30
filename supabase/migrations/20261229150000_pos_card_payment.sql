-- Datáfono en mostrador: se distingue de la transferencia sin mover totales de caja ni reportes.
-- La venta sigue siendo POS:transfer / POS:mixed; 'card' indica que esa parte entró por datáfono.
alter table public.orders
  drop constraint if exists orders_checkout_payment_method_check;

alter table public.orders
  add constraint orders_checkout_payment_method_check
    check (checkout_payment_method in ('wompi', 'transfer', 'card'));

comment on column public.orders.checkout_payment_method is
  'wompi: pasarela (valor por defecto); transfer: pago manual con comprobante en tienda; card: datáfono en venta de mostrador.';
