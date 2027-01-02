import type { ReactNode, SVGProps } from "react";
import { lockedNavItemMeta } from "@/lib/admin-nav-allowed";

function Icon(props: SVGProps<SVGSVGElement> & { children: ReactNode }) {
  const { children, className = "", ...rest } = props;
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`size-5 shrink-0 ${className}`}
      aria-hidden
      {...rest}
    >
      {children}
    </svg>
  );
}

export type AdminNavItem = {
  href: string;
  label: string;
  icon: ReactNode;
  /** Submenú (p. ej. Productos / Kits bajo Inventario). */
  children?: AdminNavItem[];
  /** La cuenta no lo tiene habilitado: se muestra para adquirirlo. */
  locked?: boolean;
  lockedPitch?: string;
};

export type AdminNavSection = {
  title: string;
  items: AdminNavItem[];
};

/**
 * Menú admin visible. Rutas en mantenimiento (banners, cupones, envíos, ajustes)
 * no se listan hasta reactivarlas.
 * Para apagar un módulo por cuenta (Cuentas), ver lib/admin-account-modules.ts.
 */
export const ADMIN_NAV_SECTIONS: AdminNavSection[] = [
  {
    title: "Comercial",
    items: [
      {
        href: "/admin",
        label: "Reportes",
        icon: (
          <Icon>
            <path d="M4 20V10M10 20V4M16 20v-7M21 20H3" />
          </Icon>
        ),
      },
      {
        href: "/admin/caja",
        label: "Caja",
        icon: (
          <Icon>
            <path d="M3 7h18v13H3zM3 7l3-3h12l3 3M16 13h2" />
          </Icon>
        ),
      },
      {
        href: "/admin/ventas",
        label: "Ventas",
        icon: (
          <Icon>
            <path d="M5 3v18l3-2 2 2 2-2 2 2 2-2 3 2V3zM9 8h6M9 12h6" />
          </Icon>
        ),
      },
      {
        href: "/admin/creditos",
        label: "Créditos",
        icon: (
          <Icon>
            <path d="M3 6h18v12H3zM3 10h18M7 15h3" />
          </Icon>
        ),
      },
      {
        href: "/admin/proveedores",
        label: "Proveedores",
        icon: (
          <Icon>
            <path d="M2 6h12v11H2zM14 10h4l4 4v3h-8M6 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4M18 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4" />
          </Icon>
        ),
      },
      {
        href: "/admin/egresos",
        label: "Gastos",
        icon: (
          <Icon>
            <path d="M12 3v14M6 11l6 6 6-6M4 21h16" />
          </Icon>
        ),
      },
      {
        href: "/admin/products",
        label: "Inventario",
        icon: (
          <Icon>
            <path d="M12 3l9 5v8l-9 5-9-5V8zM3 8l9 5 9-5M12 13v8" />
          </Icon>
        ),
        children: [
          {
            href: "/admin/products",
            label: "Productos",
            icon: (
              <Icon>
                <path d="M21 16V8l-9-5-9 5v8l9 5 9-5z" />
                <path d="M3.3 7 12 12l8.7-5" />
              </Icon>
            ),
          },
          {
            href: "/admin/traslados",
            label: "Traslados",
            icon: (
              <Icon>
                <path d="M7 7h11" />
                <path d="m15 4 3 3-3 3" />
                <path d="M17 17H6" />
                <path d="m9 14-3 3 3 3" />
              </Icon>
            ),
          },
          {
            href: "/admin/kits",
            label: "Kits",
            icon: (
              <Icon>
                <path d="M16.5 9.4 12 12 7.5 9.4" />
                <path d="M21 16V8l-9-5-9 5v8l9 5 9-5z" />
                <path d="M12 12v9" />
              </Icon>
            ),
          },
        ],
      },
      {
        href: "/admin/customers",
        label: "Clientes",
        icon: (
          <Icon>
            <path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M2 21a7 7 0 0 1 14 0M17 4a4 4 0 0 1 0 7M19 15a6 6 0 0 1 3 6" />
          </Icon>
        ),
      },
    ],
  },
  {
    title: "Configuración",
    items: [
      {
        href: "/admin/configuracion",
        label: "Configuración",
        icon: (
          <Icon>
            <path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5M9 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5" />
          </Icon>
        ),
      },
      {
        href: "/admin/cuenta",
        label: "Mi cuenta",
        icon: (
          <Icon>
            <circle cx="12" cy="8" r="4" />
            <path d="M4 20v-1a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7v1" />
          </Icon>
        ),
      },
      {
        href: "/admin/usuarios",
        label: "Equipo",
        icon: (
          <Icon>
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </Icon>
        ),
      },
      {
        href: "/admin/sucursales",
        label: "Sucursales",
        icon: (
          <Icon>
            <path d="M4 21V7l8-4 8 4v14" />
            <path d="M8 21v-5h8v5M8 9h.01M12 9h.01M16 9h.01M8 12h.01M12 12h.01M16 12h.01" />
          </Icon>
        ),
      },
      {
        href: "/admin/actividades",
        label: "Registros",
        icon: (
          <Icon>
            <path d="M4 11h16" />
            <path d="M4 7h10" />
            <path d="M4 15h8" />
            <path d="M18 15h2" />
            <path d="M18 11h2" />
            <circle cx="18" cy="7" r="2" />
          </Icon>
        ),
      },
    ],
  },
];

/** Ícono de un módulo del menú, para repetirlo fuera de él (botón Crear). */
export function adminNavIcon(href: string): ReactNode {
  for (const { items } of ADMIN_NAV_SECTIONS) {
    for (const item of items) {
      if (item.href === href) return item.icon;
      const child = item.children?.find((c) => c.href === href);
      if (child) return child.icon;
    }
  }
  return null;
}

const PRODUCTS_HREF = "/admin/products";
const KITS_HREF = "/admin/kits";
const TRANSFERS_HREF = "/admin/traslados";
const VENTAS_HREF = "/admin/ventas";
const CREDITOS_HREF = "/admin/creditos";
const ORDERS_HREF = "/admin/orders";
const CUSTOMERS_HREF = "/admin/customers";
const USUARIOS_HREF = "/admin/usuarios";
const CUENTA_HREF = "/admin/cuenta";
const CONFIGURACION_HREF = "/admin/configuracion";

function pathMatches(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin";
  const pathOnly = href.split("?")[0] ?? href;
  return pathname === pathOnly || pathname.startsWith(`${pathOnly}/`);
}

export function adminNavItemActive(
  pathname: string,
  href: string,
  item?: AdminNavItem,
): boolean {
  if (item?.children?.length) {
    return item.children.some((child) =>
      adminNavItemActive(pathname, child.href),
    );
  }
  if (href === CONFIGURACION_HREF) {
    return (
      pathname === CONFIGURACION_HREF ||
      pathname.startsWith(`${CONFIGURACION_HREF}/`)
    );
  }
  if (href === CUENTA_HREF) {
    return pathname === CUENTA_HREF || pathname.startsWith(`${CUENTA_HREF}/`);
  }
  if (href === USUARIOS_HREF) {
    return pathname === USUARIOS_HREF || pathname.startsWith(`${USUARIOS_HREF}/`);
  }
  if (href === CREDITOS_HREF) {
    return (
      pathname === CREDITOS_HREF || pathname.startsWith(`${CREDITOS_HREF}/`)
    );
  }
  if (href === VENTAS_HREF) {
    return (
      pathname === VENTAS_HREF ||
      pathname.startsWith(`${VENTAS_HREF}/`) ||
      pathname === ORDERS_HREF ||
      pathname.startsWith(`${ORDERS_HREF}/`)
    );
  }
  if (href === PRODUCTS_HREF) {
    return pathname === PRODUCTS_HREF || pathname.startsWith(`${PRODUCTS_HREF}/`);
  }
  if (href === KITS_HREF) {
    return pathname === KITS_HREF || pathname.startsWith(`${KITS_HREF}/`);
  }
  if (href === TRANSFERS_HREF) {
    return (
      pathname === TRANSFERS_HREF || pathname.startsWith(`${TRANSFERS_HREF}/`)
    );
  }
  if (href === CUSTOMERS_HREF) {
    return (
      pathname === CUSTOMERS_HREF || pathname.startsWith(`${CUSTOMERS_HREF}/`)
    );
  }
  return pathMatches(pathname, href);
}

function asLockedNavItem(item: AdminNavItem): AdminNavItem | null {
  const meta = lockedNavItemMeta(item.href);
  if (!meta) return null;
  return {
    ...item,
    href: meta.href,
    locked: true,
    lockedPitch: meta.pitch,
    children: undefined,
  };
}

function filterNavItem(
  item: AdminNavItem,
  allowed: Set<string>,
  locked: Set<string>,
): AdminNavItem | null {
  if (item.children?.length) {
    const children = item.children
      .map((child) => filterNavItem(child, allowed, locked))
      .filter((child): child is AdminNavItem => child != null);
    const parentAllowed = allowed.has(item.href);
    const parentLocked = !parentAllowed && locked.has(item.href);
    if (children.length === 0) {
      if (parentAllowed) return { ...item, children: undefined };
      if (parentLocked) return asLockedNavItem(item);
      return null;
    }
    if (parentLocked) {
      const lockedParent = asLockedNavItem(item);
      if (!lockedParent) return { ...item, children };
      const extras = children.filter((child) => child.href !== lockedParent.href);
      return extras.length > 0 ? { ...lockedParent, children: extras } : lockedParent;
    }
    return {
      ...item,
      href: parentAllowed ? item.href : children[0]!.href,
      children,
    };
  }
  if (allowed.has(item.href)) return item;
  if (locked.has(item.href)) return asLockedNavItem(item);
  return null;
}

export function filterAdminNavSections(
  allowedNavHrefs: string[],
  lockedNavHrefs: string[] = [],
): AdminNavSection[] {
  const allowed = new Set(allowedNavHrefs);
  const locked = new Set(lockedNavHrefs);
  return ADMIN_NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items
      .map((item) => filterNavItem(item, allowed, locked))
      .filter((item): item is AdminNavItem => item != null),
  })).filter((section) => section.items.length > 0);
}

/** Items de primer nivel para la barra inferior (los hijos no se duplican como tabs). */
export function flattenAdminNavItems(
  sections: AdminNavSection[],
): AdminNavItem[] {
  return sections.flatMap((section) => section.items);
}

export function isInventorySectionPath(pathname: string): boolean {
  return (
    pathname === PRODUCTS_HREF ||
    pathname.startsWith(`${PRODUCTS_HREF}/`) ||
    pathname === KITS_HREF ||
    pathname.startsWith(`${KITS_HREF}/`) ||
    pathname === TRANSFERS_HREF ||
    pathname.startsWith(`${TRANSFERS_HREF}/`)
  );
}
