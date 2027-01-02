import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";

/** Regreso al listado, encima del título de una pantalla de detalle o formulario. */
export function AdminBackLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="-ml-1 mb-2 inline-flex min-h-9 items-center gap-1 text-[15px] text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
    >
      <ChevronLeft className="size-4 shrink-0" strokeWidth={1.75} aria-hidden />
      {children}
    </Link>
  );
}
