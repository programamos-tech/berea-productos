"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

/** Botón primario de formularios admin (zinc — coral solo en CTAs sueltos tipo +). */
export const adminPrimarySubmitButtonClass =
  "font-medium disabled:cursor-not-allowed inline-flex h-11 items-center justify-center rounded-lg bg-[var(--admin-coral)] text-[15px] text-white transition-colors hover:bg-[var(--admin-coral-hover)] disabled:opacity-50";

/** Ancho completo en columnas laterales de formularios de alta. */
export const adminPrimarySubmitButtonFullWidthClass = `mt-5 w-full ${adminPrimarySubmitButtonClass}`;

type AdminFormSubmitButtonProps = {
  children: ReactNode;
  pendingLabel?: string;
  disabled?: boolean;
  className?: string;
} & Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  "type" | "disabled" | "className" | "children"
>;

/** Deshabilita el envío mientras la server action está en curso (evita duplicados). */
export function AdminFormSubmitButton({
  children,
  pendingLabel = "Guardando…",
  disabled = false,
  className = adminPrimarySubmitButtonFullWidthClass,
  ...buttonProps
}: AdminFormSubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={disabled || pending}
      className={className}
      {...buttonProps}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}
