import { AdminBackLink } from "@/components/admin/AdminBackLink";
import { AdminNewPageShell } from "@/components/admin/AdminNewPageShell";
import { SupplierForm } from "@/components/admin/SupplierForm";
import { panelStrongClass } from "@/lib/panel-styles";

export const dynamic = "force-dynamic";

export default async function AdminNuevoProveedorPage({
  searchParams,
}: {
  searchParams: Promise<{ para?: string }>;
}) {
  const { para } = await searchParams;

  return (
    <AdminNewPageShell>
      <AdminBackLink href="/admin/proveedores">Proveedores</AdminBackLink>
      <h1 className={`mb-5 text-title font-medium ${panelStrongClass}`}>Nuevo proveedor</h1>
      <SupplierForm next={para === "orden" ? "orden" : undefined} />
    </AdminNewPageShell>
  );
}
