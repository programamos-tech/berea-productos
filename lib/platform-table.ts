import { panelRowClass } from "@/lib/panel-styles";

/**
 * Tablas de la administración de Berea. En celular cada fila pasa a ser un bloque de
 * dos columnas, con el mismo HTML.
 */
export const platformTableClass = "w-full text-left max-md:block";
export const platformTheadClass = "max-md:hidden";
export const platformRowClass = `${panelRowClass} max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:items-center max-md:gap-x-4 max-md:gap-y-2 max-md:py-4 max-md:first:border-t-0`;
export const platformCellClass = "align-middle md:py-3.5 md:pr-5";
/** Celda de acciones: última columna, o un renglón completo en celular. */
export const platformActionsClass =
  "align-middle md:py-2 max-md:order-last max-md:col-span-2";

/** Sin tildes ni mayúsculas, para buscar. */
export function searchable(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}
