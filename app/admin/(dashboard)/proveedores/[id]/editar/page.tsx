import { notFound } from "next/navigation";
import { AdminBackLink } from "@/components/admin/AdminBackLink";
import { AdminNewPageShell } from "@/components/admin/AdminNewPageShell";
import { SupplierForm } from "@/components/admin/SupplierForm";
import { panelStrongClass } from "@/lib/panel-styles";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminEditarProveedorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data: supplier } = await supabase
    .from("suppliers")
    .select("id,name,document_id,phone,email,address,notes")
    .eq("id", id)
    .maybeSingle();
  if (!supplier) notFound();

  return (
    <AdminNewPageShell>
      <AdminBackLink href={`/admin/proveedores/${id}`}>{supplier.name}</AdminBackLink>
      <h1 className={`mb-5 text-title font-medium ${panelStrongClass}`}>Editar proveedor</h1>
      <SupplierForm supplier={supplier} />
    </AdminNewPageShell>
  );
}
