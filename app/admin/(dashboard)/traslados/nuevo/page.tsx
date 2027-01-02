import { AdminBackLink } from "@/components/admin/AdminBackLink";
import { sendStockTransfer } from "@/app/actions/admin/stock-transfers";
import { AdminNewPageShell } from "@/components/admin/AdminNewPageShell";
import { StockTransferForm } from "@/components/admin/StockTransferForm";
import { fetchBranchInventoryMap } from "@/lib/branch-inventory";
import {
  requireAccountModule,
  requireAdminPermission,
} from "@/lib/require-admin-permission";
import { stockTransferErrorMessage } from "@/lib/stock-transfers";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminNuevoTrasladoPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string; error?: string; message?: string }>;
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
    }
  }

  const errorMessage =
    sp.message?.trim() ||
    (sp.error ? stockTransferErrorMessage(sp.error) : null);

  return (
    <AdminNewPageShell>
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2 gap-y-2">
        <div className="min-w-0">
          <AdminBackLink href="/admin/traslados">Traslados</AdminBackLink>
          <h1 className="text-[22px] font-medium leading-tight tracking-[-0.01em] text-zinc-900 sm:text-[28px] dark:text-zinc-100">
            Nuevo traslado
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-zinc-500">
            Al enviar, las unidades salen de la sucursal de origen. Entran en la
            de destino cuando confirmen que llegaron.
          </p>
        </div>
      </header>
      {branches.length < 2 ? (
        <p className="text-[15px] text-[#8a5a00] dark:text-amber-300">
          Necesitas al menos dos sucursales activas para trasladar inventario.
        </p>
      ) : (
        <StockTransferForm
          branches={branches}
          initialFromId={perm.branchContext.active.id}
          formAction={sendStockTransfer}
          initialLine={initialLine}
          errorMessage={errorMessage}
        />
      )}
    </AdminNewPageShell>
  );
}
