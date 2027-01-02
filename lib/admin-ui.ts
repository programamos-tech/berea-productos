/** Texto negativo (pérdida / faltante): rojo suave armonizado con Berea House. */
export const adminCashNegativeTextClass =
  "text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)]";

/** Texto OK / ganancia: verde fresco alineado al teal de marca. */
export const adminCashOkTextClass =
  "text-[var(--admin-profit)] dark:text-[var(--admin-profit-dark)]";

/** Paneles del backoffice: borde zinc neutro. */
export const adminPanelClass =
  "border-t border-zinc-200 dark:border-zinc-800";

/** Variante más redondeada (detalle cliente, ficha producto). */
export const adminPanelLgClass =
  "border-t border-zinc-200 dark:border-zinc-800";

/** Contenedor de tabla con borde (listas densas). */
export const adminTableWrapClass =
  "overflow-hidden";

/** Tarjeta responsive (p. ej. listado de productos en vista móvil/tablet). */
export const adminProductCardClass =
  "flex h-full flex-col border-t border-zinc-200 py-4 dark:border-zinc-800";

/** Cancelar / secundario en modales y barras. */
export const adminButtonCancelClass =
  "inline-flex h-11 items-center justify-center rounded-lg border border-zinc-300 bg-white px-4 text-[15px] font-medium text-zinc-900 transition-colors hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-transparent dark:text-zinc-100 dark:hover:bg-zinc-800";

/** Acción secundaria ancha (p. ej. Imprimir, Actualizar lista). */
export const adminButtonToolbarOutlineClass =
  "inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 text-[15px] font-medium text-zinc-900 transition-colors hover:bg-zinc-50 sm:w-auto dark:border-zinc-700 dark:bg-transparent dark:text-zinc-100 dark:hover:bg-zinc-800";

/** Título de páginas de listado admin (Reportes, Caja, Ventas, etc.). */
export const adminPageTitleClass =
  "text-[22px] font-medium leading-tight tracking-[-0.01em] text-zinc-900 sm:text-[28px] dark:text-zinc-100";

/** Subtítulo bajo el título de listado. */
export const adminPageSubtitleClass =
  "mt-1.5 text-[15px] leading-snug text-zinc-500 dark:text-zinc-400";

/** Label de filtros de listados (misma escala que headers densos). */
export const adminFilterLabelClass =
  "mb-1.5 block text-[15px] text-zinc-500 dark:text-zinc-400";

/**
 * Input/select de filtros — misma altura que botones de toolbar y selector de tienda (~40px).
 */
export const adminFilterInputClass =
  "box-border h-11 w-full min-w-0 rounded-lg border border-zinc-300 bg-white px-3 text-base text-zinc-900 transition-colors placeholder:text-zinc-500 focus:border-[var(--admin-coral)] focus:outline-none focus:ring-1 focus:ring-[var(--admin-coral)] sm:text-[15px] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-400";

/** Base de botones de cabecera / filtros — misma escala tipográfica que el nav del sidebar. */
export const adminToolbarBtnBaseClass =
  "inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg border px-4 text-[15px] font-medium transition-colors";

export const adminToolbarBtnPrimaryClass =
  "border-[var(--admin-coral)] bg-[var(--admin-coral)] text-white hover:border-[var(--admin-coral-hover)] hover:bg-[var(--admin-coral-hover)]";

/** Segmented / vista activa — zinc, no pastilla coral. */
export const adminToolbarBtnActiveClass =
  "border-transparent bg-[var(--admin-coral-mist)] text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100";

export const adminToolbarBtnIdleClass =
  "border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-transparent dark:text-zinc-100 dark:hover:bg-zinc-800";

/** Botón ícono (refresh) — mismo alto que los botones de toolbar. */
export const adminToolbarIconBtnClass =
  "inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-transparent dark:text-zinc-100 dark:hover:bg-zinc-800 transition-colors";
