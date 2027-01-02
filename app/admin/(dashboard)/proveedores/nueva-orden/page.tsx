import { redirect } from "next/navigation";
import { AdminBackLink } from "@/components/admin/AdminBackLink";
import { AdminNewPageShell } from "@/components/admin/AdminNewPageShell";
import { SupplierOrderForm } from "@/components/admin/SupplierOrderForm";
import { todayYmdInReportStore } from "@/lib/admin-report-range";
import { panelStrongClass } from "@/lib/panel-styles";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminNuevaOrdenProveedorPage({
  searchParams,
}: {
  searchParams: Promise<{ proveedor?: string | string[] }>;
}) {
  const { proveedor } = await searchParams;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("suppliers")
    .select("id,name")
    .order("name", { ascending: true });
  if (error) throw new Error(error.message);
  const suppliers = (data ?? []).map((row) => ({
    id: String(row.id),
    name: String(row.name ?? "Proveedor"),
  }));
  if (suppliers.length === 0) redirect("/admin/proveedores/nuevo?para=orden");
  const fixed = suppliers.find((supplier) => supplier.id === proveedor);

  return (
    <AdminNewPageShell>
      <AdminBackLink
        href={fixed ? `/admin/proveedores/${fixed.id}` : "/admin/proveedores"}
      >
        {fixed?.name ?? "Proveedores"}
      </AdminBackLink>
      <h1 className={`mb-5 text-title font-medium ${panelStrongClass}`}>
        Nueva orden de compra
      </h1>
      <SupplierOrderForm
        suppliers={suppliers}
        initialSupplierId={fixed?.id ?? (suppliers.length === 1 ? suppliers[0].id : "")}
        today={todayYmdInReportStore()}
      />
    </AdminNewPageShell>
  );
}
