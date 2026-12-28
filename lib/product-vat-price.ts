/**
 * El precio guardado en `products.price_cents` es la base **sin IVA**.
 * El precio final al cliente (POS / etiqueta con IVA) =
 *   base × (1 + IVA/100) cuando `has_vat`, con IVA **fijo** al tipo general CO (19 %),
 *   y luego a la centena de peso más cercana (72.798 → 72.800).
 *
 * No se “ajusta” el porcentaje al bruto redondeado del catálogo: `vat_percent` en BD
 * queda en 19 para referencia; los cálculos usan siempre `SALE_VAT_PERCENT`.
 */

/** IVA general ventas bienes Colombia (información / cálculo único). */
export const SALE_VAT_PERCENT = 19;

export function unitPriceNetCents(price_cents: number): number {
  return Math.max(0, Math.round(Number(price_cents ?? 0)));
}

export function unitPriceGrossCents(
  price_cents: number,
  has_vat: boolean | null | undefined,
  _vat_percent: number | null | undefined,
): number {
  const base = unitPriceNetCents(price_cents);
  if (!has_vat) return base;
  const gross = Math.floor((base * (100 + SALE_VAT_PERCENT)) / 100);
  return Math.round(gross / 100) * 100;
}

/** Con IVA al peso, sin llevar a la centena. */
export function unitPriceGrossExactCents(
  price_cents: number,
  has_vat: boolean | null | undefined,
): number {
  const base = unitPriceNetCents(price_cents);
  if (!has_vat) return base;
  return Math.round((base * (100 + SALE_VAT_PERCENT)) / 100);
}

export function unitVatAmountCents(
  price_cents: number,
  has_vat: boolean | null | undefined,
  _vat_percent: number | null | undefined,
): number {
  const net = unitPriceNetCents(price_cents);
  const gross = unitPriceGrossCents(price_cents, has_vat, null);
  return Math.max(0, gross - net);
}

function storefrontFlag(storefrontConfig: unknown, key: string): boolean {
  if (!storefrontConfig || typeof storefrontConfig !== "object" || Array.isArray(storefrontConfig)) {
    return false;
  }
  return (storefrontConfig as Record<string, unknown>)[key] === true;
}

export type PosPricePolicy = {
  /** Cobrar más que el precio de lista. */
  allowHigher: boolean;
  /** Cobrar menos que el precio de lista (hasta $0), con Cobrar o descuentos. */
  allowBelow: boolean;
  /** Cobrar menos que el costo de adquisición. Apagado salvo que la cuenta lo pida. */
  allowBelowCost: boolean;
};

/** Todos apagados si la cuenta no guardó los flags. */
export function posPricePolicyFromConfig(storefrontConfig: unknown): PosPricePolicy {
  return {
    allowHigher: storefrontFlag(storefrontConfig, "pos_allow_higher_price"),
    allowBelow: storefrontFlag(storefrontConfig, "pos_allow_below_price"),
    allowBelowCost: storefrontFlag(storefrontConfig, "pos_allow_below_cost"),
  };
}

export function posUnitViolatesPricePolicy(
  unitFinalGross: number,
  catalogGross: number,
  policy: PosPricePolicy,
): boolean {
  const unit = Math.max(0, Math.round(Number(unitFinalGross ?? 0)));
  const catalog = Math.max(0, Math.round(Number(catalogGross ?? 0)));
  if (unit < catalog) return !policy.allowBelow;
  if (unit > catalog) return !policy.allowHigher;
  return false;
}

/**
 * ¿El unitario cobrado (con IVA si aplica) queda por debajo del costo?
 * `cost_cents` es la base **sin IVA**, igual que `price_cents`, así que se le suma
 * el IVA para comparar. Se toma el menor entre el valor exacto y el redondeado a la
 * centena para no rechazar una venta hecha justo al costo.
 * Sin costo registrado (0 o null) no hay contra qué comparar.
 */
export function posUnitBelowCost(
  unitFinalGross: number,
  costCents: number | null | undefined,
  hasVat: boolean | null | undefined,
): boolean {
  const cost = unitPriceNetCents(costCents ?? 0);
  if (cost <= 0) return false;
  const floor = Math.min(
    unitPriceGrossExactCents(cost, hasVat),
    unitPriceGrossCents(cost, hasVat, null),
  );
  return Math.max(0, Math.round(Number(unitFinalGross ?? 0))) < floor;
}

/**
 * Unitario POS: catálogo, o el cobrado si el vendedor escribió un valor
 * (`null` = catálogo; `0` = gratis).
 * `gross` es el valor de ticket (con IVA si aplica) — el que debe ir a la factura.
 */
export function posCustomSaleUnits(
  catalogNetCents: number,
  hasVat: boolean | null | undefined,
  chargedGrossCents: number | null | undefined,
): { net: number; gross: number } {
  const catalogNet = unitPriceNetCents(catalogNetCents);
  const catalogGross = unitPriceGrossCents(catalogNet, hasVat, null);
  if (chargedGrossCents == null) return { net: catalogNet, gross: catalogGross };
  const charged = Math.round(Number(chargedGrossCents));
  if (!Number.isFinite(charged) || charged < 0) {
    return { net: catalogNet, gross: catalogGross };
  }
  return {
    net: unitNetFromPosChargedUnitCents(charged, hasVat, null),
    gross: charged,
  };
}

/** Etiqueta de IVA en UI (no usar `vat_percent` heredado con tasas “adaptadas”). */
export function saleVatPercentLabel(has_vat: boolean | null | undefined): number | null {
  return has_vat ? SALE_VAT_PERCENT : null;
}

/**
 * Unitario cobrado en POS (típico: **con IVA** en el ticket) → base sin IVA por unidad.
 * Si el producto no lleva IVA, el cobrado es la base.
 */
export function unitNetFromPosChargedUnitCents(
  chargedUnitCents: number,
  has_vat: boolean | null | undefined,
  _vat_percent: number | null | undefined,
): number {
  const g = Math.max(0, Math.round(Number(chargedUnitCents ?? 0)));
  if (!has_vat) return g;
  return Math.round(g / (1 + SALE_VAT_PERCENT / 100));
}
