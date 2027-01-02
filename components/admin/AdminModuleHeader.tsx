import type { ReactNode } from "react";

/** Módulo al que pertenece el título. El diseño actual no muestra ícono. */
export type AdminModuleIcon =
  | "reportes"
  | "caja"
  | "ventas"
  | "creditos"
  | "proveedores"
  | "gastos"
  | "inventario"
  | "traslados"
  | "kits"
  | "clientes"
  | "configuracion"
  | "cuenta"
  | "equipo"
  | "sucursales"
  | "registros"
  | "cuentas"
  | "conceptos";

type Props = {
  title: string;
  subtitle?: ReactNode;
  branchName?: string | null;
  icon?: AdminModuleIcon;
  actions?: ReactNode;
  actionsClassName?: string;
  /** Esconde el subtítulo en celular, cuando solo describe el módulo. */
  compactOnPhone?: boolean;
};

export function AdminModuleHeader({
  title,
  subtitle,
  branchName,
  actions,
  actionsClassName,
  compactOnPhone = false,
}: Props) {
  const branch = branchName?.trim();

  return (
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 pb-2">
      <div className={`min-w-0 flex-1 ${compactOnPhone ? "basis-auto sm:basis-64" : "basis-64"}`}>
        <h1 className="text-[22px] font-medium leading-tight tracking-[-0.01em] text-zinc-900 sm:text-[28px] dark:text-zinc-100">
          {title}
        </h1>
        {subtitle || branch ? (
          <div className={`${compactOnPhone ? "max-sm:hidden " : ""}mt-1.5 text-[15px] text-zinc-500 dark:text-zinc-400 [&_p]:mt-0 [&_p:not(.hidden)]:inline sm:[&_p]:inline`}>
            {/* En celular la sucursal ya está arriba, junto al logo. */}
            {branch ? <span className="max-sm:hidden">{branch}</span> : null}
            {branch && subtitle ? (
              <span
                className="mx-2 max-sm:hidden"
                aria-hidden
              >
                ·
              </span>
            ) : null}
            {subtitle ? <div className="inline">{subtitle}</div> : null}
          </div>
        ) : null}
      </div>
      {actions ? (
        <div
          className={
            actionsClassName ?? "flex flex-wrap items-center justify-end gap-2"
          }
        >
          {actions}
        </div>
      ) : null}
    </header>
  );
}
