import { StatusDot } from "@/components/admin/StatusDot";
import { LOW_STOCK_MAX } from "@/lib/admin-low-stock-notifications";

/** Estado del stock de un producto en la sucursal: punto y palabra. */
export function ProductStockStatus({ stock }: { stock: number }) {
  if (stock <= 0) return <StatusDot tone="red">Sin stock</StatusDot>;
  if (stock <= LOW_STOCK_MAX) {
    return <StatusDot tone="amber">Stock bajo</StatusDot>;
  }
  return <StatusDot tone="green">Con stock</StatusDot>;
}
