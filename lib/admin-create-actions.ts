import type { PermissionKey, PermissionMap } from "@/lib/admin-permissions";

/** Opción del botón "Crear" de la barra superior. */
export type AdminCreateAction = {
  href: string;
  /** Texto dentro del menú. */
  label: string;
  /** Texto del botón cuando el rol solo puede crear esto. */
  soloLabel: string;
  /** Módulo del menú lateral del que toma el ícono. */
  navHref: string;
};

/** En orden de uso: la factura va primero porque es lo que más se crea. */
const CREATE_ACTIONS: (AdminCreateAction & {
  permission: PermissionKey;
  needsSeveralBranches?: boolean;
})[] = [
  {
    href: "/admin/ventas/nueva",
    label: "Factura",
    soloLabel: "Nueva factura",
    navHref: "/admin/ventas",
    permission: "ventas_crear",
  },
  {
    href: "/admin/customers/new",
    label: "Cliente",
    soloLabel: "Nuevo cliente",
    navHref: "/admin/customers",
    permission: "clientes_crear",
  },
  {
    href: "/admin/products/new",
    label: "Producto",
    soloLabel: "Nuevo producto",
    navHref: "/admin/products",
    permission: "productos_crear",
  },
  {
    href: "/admin/egresos?nuevo=1",
    label: "Gasto",
    soloLabel: "Nuevo gasto",
    navHref: "/admin/egresos",
    permission: "egresos_crear",
  },
  {
    href: "/admin/proveedores/nueva-orden",
    label: "Orden de compra",
    soloLabel: "Nueva orden de compra",
    navHref: "/admin/proveedores",
    permission: "proveedores_ver",
  },
  {
    href: "/admin/traslados/nuevo",
    label: "Traslado",
    soloLabel: "Nuevo traslado",
    navHref: "/admin/traslados",
    permission: "stock_transferir",
    needsSeveralBranches: true,
  },
  {
    href: "/admin/kits/nuevo",
    label: "Kit",
    soloLabel: "Nuevo kit",
    navHref: "/admin/kits",
    permission: "kits_gestionar",
  },
];

/**
 * Lo que esta sesión puede crear. `permissions` ya viene sin los módulos
 * apagados de la cuenta, así que no se ofrece nada que la página rechace.
 */
export function adminCreateActions(
  permissions: PermissionMap,
  branchCount: number,
): AdminCreateAction[] {
  return CREATE_ACTIONS.filter(
    (action) =>
      Boolean(permissions[action.permission]) &&
      (!action.needsSeveralBranches || branchCount > 1),
  ).map(({ href, label, soloLabel, navHref }) => ({
    href,
    label,
    soloLabel,
    navHref,
  }));
}
