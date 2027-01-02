import { notFound } from "next/navigation";
import { AdminBackLink } from "@/components/admin/AdminBackLink";
import { OperatorAccountEditForm } from "@/components/admin/OperatorAccountEditForm";
import { panelStrongClass } from "@/lib/panel-styles";
import { isActingTenantId } from "@/lib/platform-operator";
import { requirePlatformOperator } from "@/lib/platform-operator-actions";
import { parseTenantBrand } from "@/lib/tenant-brand";

export const dynamic = "force-dynamic";

export default async function AdminCuentaEditarPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { service } = await requirePlatformOperator();
  if (!isActingTenantId(id)) notFound();
  const { data: tenant } = await service
    .from("tenants")
    .select("id, name, account_holder_name, account_holder_email, brand")
    .eq("id", id)
    .eq("kind", "customer")
    .maybeSingle();
  if (!tenant) notFound();
  const brand = parseTenantBrand(tenant.brand);
  const tradeName = brand.trade_name || String(tenant.name);

  return (
    <div className="w-full min-w-0">
      <AdminBackLink href={`/admin/cuentas/${id}`}>{tradeName}</AdminBackLink>
      <h1 className={`mb-5 text-title font-medium ${panelStrongClass}`}>Editar datos</h1>
      <OperatorAccountEditForm
        values={{
          tenantId: id,
          holder_name: tenant.account_holder_name ?? "",
          holder_email: tenant.account_holder_email ?? "",
          whatsapp: brand.whatsapp ?? "",
          phone: brand.phone ?? "",
          trade_name: tradeName,
          legal_name: brand.legal_name ?? "",
          tax_nit: brand.tax_nit ?? "",
          tax_regime: brand.tax_regime ?? "",
          city: brand.city ?? "",
          address: brand.address ?? "",
          business_email: brand.email ?? "",
        }}
      />
    </div>
  );
}
