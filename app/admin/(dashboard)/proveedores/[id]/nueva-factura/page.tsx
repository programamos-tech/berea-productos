import { redirect } from "next/navigation";

/** Ruta anterior: crear la compra a un proveedor es «Nueva orden». */
export default async function AdminProveedorNuevaFacturaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/admin/proveedores/nueva-orden?proveedor=${id}`);
}
