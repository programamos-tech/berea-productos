import { createElement } from "react";
import {
  Banknote,
  Bike,
  Fuel,
  HandCoins,
  House,
  Landmark,
  Lightbulb,
  Megaphone,
  Monitor,
  Package,
  ReceiptText,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Users,
  Utensils,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { ExpenseKind } from "@/lib/expenses-constants";

/**
 * Ícono según palabras del concepto, que puede ser del catálogo o texto libre.
 * Gana la primera regla que coincide: las específicas van antes.
 */
const ICON_RULES: readonly [RegExp, LucideIcon][] = [
  [/proveedor/, Package],
  [/\bseguros?\b/, ShieldCheck],
  [/banco|bancari|traslado|cierre de caja|utilidades|socios/, Landmark],
  [/seguridad social|prestaciones|nomina|sueldo|personal|turno/, Users],
  [/domicilio|mensajer/, Bike],
  [/flete|envio|transporte/, Truck],
  [/gasolina|combustible|peaje|parqueo/, Fuel],
  [/aliment|almuerzo|comida|viatico|representacion/, Utensils],
  [/arriendo|administracion/, House],
  [/servicio publico|energia|\bagua\b|\bluz\b|linea|internet|telefon/, Lightbulb],
  [/publicidad|marketing/, Megaphone],
  [/software|soporte|web/, Monitor],
  [/arreglo|mantenimiento|reparacion/, Wrench],
  [/interes|prestamo|datafono|4x|comision|transaccion/, HandCoins],
  [/insumo|papeleria|bolsa|material|compra/, ShoppingBag],
  [
    /\biva\b|\bica\b|renta|retencion|impuesto|tribut|predial|patrimonio|camara de comercio|honorario/,
    ReceiptText,
  ],
];

function iconForConcept(concept: string): LucideIcon {
  const text = concept
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return ICON_RULES.find(([rule]) => rule.test(text))?.[1] ?? Banknote;
}

/**
 * Solo la paleta de Berea: morado para gasto y morado oscuro para egreso.
 * El mismo par va en el ícono y en la etiqueta.
 */
export const expenseKindTextClass: Record<ExpenseKind, string> = {
  gasto: "text-[var(--admin-coral-hover)] dark:text-[#b79cf6]",
  egreso: "text-[var(--admin-coral-deep)] dark:text-[#ddd1fc]",
};

const tileClass: Record<ExpenseKind, string> = {
  gasto: "bg-[var(--admin-coral-mist)] dark:bg-[#b79cf6]/10",
  egreso: "bg-[#e5defc] dark:bg-[#b79cf6]/25",
};

export function ExpenseConceptIcon({
  concept,
  kind,
  muted = false,
}: {
  concept: string;
  kind: ExpenseKind;
  /** Anulado: en gris, para que no compita con los vigentes. */
  muted?: boolean;
}) {
  return (
    <span
      className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${
        muted
          ? "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
          : `${tileClass[kind]} ${expenseKindTextClass[kind]}`
      }`}
      aria-hidden
    >
      {createElement(iconForConcept(concept), {
        className: "size-5",
        strokeWidth: 1.75,
      })}
    </span>
  );
}
