/** Piezas del diseño de Berea Facturas que comparten Ventas, Nueva factura y Caja. */

export const panelMutedClass = "text-zinc-500 dark:text-zinc-400";
export const panelStrongClass = "text-zinc-900 dark:text-zinc-100";

export const panelLabelClass = `mb-1.5 block text-[15px] ${panelMutedClass}`;

const fieldBase =
  "w-full min-w-0 rounded-lg border border-zinc-300 bg-white text-base text-zinc-900 transition-colors placeholder:text-zinc-500 focus:border-[var(--admin-coral)] focus:outline-none focus:ring-1 focus:ring-[var(--admin-coral)] disabled:opacity-60 sm:text-[15px] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-400";

/** Campo o lista de 44 px. */
export const panelInputClass = `${fieldBase} h-11 px-3`;
export const panelTextareaClass = `${fieldBase} px-3 py-2.5 leading-normal`;

export const panelThClass = `whitespace-nowrap pb-3 pr-4 text-sm font-normal ${panelMutedClass}`;
export const panelRowClass = "border-t border-zinc-200 dark:border-zinc-800";

export const panelLinkClass =
  "text-[var(--admin-coral-hover)] underline-offset-2 hover:underline dark:text-[#b79cf6]";

export const panelPrimaryBtnClass =
  "inline-flex items-center justify-center rounded-lg bg-[var(--admin-coral)] px-5 text-base font-medium text-white transition-colors hover:bg-[var(--admin-coral-hover)] disabled:cursor-not-allowed disabled:opacity-50";

export const panelSecondaryBtnClass =
  "inline-flex h-11 items-center justify-center rounded-lg border border-zinc-300 bg-white text-[15px] font-medium text-zinc-900 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:bg-transparent dark:text-zinc-100 dark:hover:bg-zinc-800";

export const panelErrorTextClass =
  "text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)]";
export const panelWarnTextClass = "text-[#8a5a00] dark:text-amber-300";
export const panelSectionTitleClass = `text-[17px] font-medium ${panelStrongClass}`;
