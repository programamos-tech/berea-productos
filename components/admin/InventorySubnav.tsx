import Link from "next/link";
import {
  adminToolbarBtnActiveClass,
  adminToolbarBtnBaseClass,
  adminToolbarBtnIdleClass,
} from "@/lib/admin-ui";

type InventoryTab = "products" | "kits" | "transfers";

type InventorySubnavProps = {
  active: InventoryTab;
  showProducts?: boolean;
  showKits?: boolean;
  showTransfers?: boolean;
};

const TABS: { id: InventoryTab; href: string; label: string }[] = [
  { id: "products", href: "/admin/products", label: "Productos" },
  { id: "transfers", href: "/admin/traslados", label: "Traslados" },
  { id: "kits", href: "/admin/kits", label: "Kits" },
];

export function InventorySubnav({
  active,
  showProducts = true,
  showKits = true,
  showTransfers = false,
}: InventorySubnavProps) {
  const visible = TABS.filter((tab) => {
    if (tab.id === "products") return showProducts;
    if (tab.id === "kits") return showKits;
    return showTransfers;
  });
  if (visible.length < 2) return null;

  return (
    <div
      className="flex items-center gap-1 rounded-lg bg-zinc-100 p-1 sm:flex-wrap sm:gap-1.5 sm:bg-transparent sm:p-0 dark:bg-zinc-800/80 sm:dark:bg-transparent"
      role="tablist"
      aria-label="Sección de inventario"
    >
      {visible.map((tab) => (
        <Link
          key={tab.id}
          href={tab.href}
          role="tab"
          aria-selected={active === tab.id}
          className={`${adminToolbarBtnBaseClass} max-sm:h-10 max-sm:flex-1 max-sm:!px-2 ${
            active === tab.id
              ? `${adminToolbarBtnActiveClass} max-sm:bg-white max-sm:dark:bg-zinc-950`
              : `${adminToolbarBtnIdleClass} max-sm:border-transparent max-sm:bg-transparent max-sm:text-zinc-500 max-sm:dark:text-zinc-400`
          }`}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}
