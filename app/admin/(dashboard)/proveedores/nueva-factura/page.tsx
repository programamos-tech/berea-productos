import { redirect } from "next/navigation";

/** Ruta anterior: crear la compra a un proveedor es «Nueva orden». */
export default function AdminNuevaFacturaProveedorPage() {
  redirect("/admin/proveedores/nueva-orden");
}
