-- POS: por defecto ninguna cuenta puede facturar por debajo del costo de adquisición.
-- Aleya conserva su forma actual de vender (obsequios a $0 y descuentos mayoristas).
update public.tenants
set storefront_config = coalesce(storefront_config, '{}'::jsonb)
  || '{"pos_allow_below_cost": true}'::jsonb
where slug = 'aleya';
