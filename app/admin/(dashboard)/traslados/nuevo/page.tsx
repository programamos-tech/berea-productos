import { AdminBackLink } from "@/components/admin/AdminBackLink";
import { AdminNewPageShell } from "@/components/admin/AdminNewPageShell";
import { StockTransferForm } from "@/components/admin/StockTransferForm";
import { fetchBranchInventoryMap } from "@/lib/branch-inventory";
import {
  requireAccountModule,
  requireAdminPermission,
} from "@/lib/require-admin-permission";
import { panelMutedClass, panelStrongClass } from "@/lib/panel-styles";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminNuevoTrasladoPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string }>;
}) {
  await requireAccountModule("traslados");
  const perm = await requireAdminPermission("stock_transferir");
  const sp = await searchParams;
  const branches = perm.branchContext.available.map((branch) => ({
    id: branch.id,
    name: branch.name,
  }));
  const supabase = await createSupabaseServerClient();
  const productId = String(sp.product ?? "").trim();
  let initialLine: {
    id: string;
    name: string;
    reference: string | null;
    quantity: number;
    available: number;
  } | null = null;
  let notice: string | null = null;

  if (/^[0-9a-f-]{36}$/i.test(productId) && branches.length >= 2) {
    const fromId = perm.branchContext.active.id;
    const [{ data: product }, stock] = await Promise.all([
      supabase
        .from("products")
        .select("id,name,reference")
        .eq("id", productId)
        .maybeSingle(),
      fetchBranchInventoryMap(supabase, fromId, [productId]),
    ]);
    const available = stock.get(productId) ?? 0;
    if (product && available > 0) {
      initialLine = {
        id: String(product.id),
        name: String(product.name),
        reference: product.reference ? String(product.reference) : null,
        quantity: 1,
        available,
      };
    } else if (product) {
      notice = `${product.name} no tiene stock en ${perm.branchContext.active.name}.`;
    }
  }

  return (
    <AdminNewPageShell>
      <AdminBackLink href="/admin/traslados">Traslados</AdminBackLink>
      <h1 className={`mb-5 text-title font-medium ${panelStrongClass}`}>
        Nuevo traslado
      </h1>
      {branches.length < 2 ? (
        <p className={`text-body ${panelMutedClass}`}>
          Necesitas al menos dos sucursales activas para trasladar inventario.
        </p>
      ) : (
        <StockTransferForm
          branches={branches}
          initialFromId={perm.branchContext.active.id}
          initialLine={initialLine}
          notice={notice}
        />
      )}
    </AdminNewPageShell>
  );
}
