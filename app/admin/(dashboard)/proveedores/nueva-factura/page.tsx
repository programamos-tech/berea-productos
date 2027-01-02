import {
  SupplierNewInvoiceForm,
  SupplierNewInvoiceHeader,
} from "@/components/admin/SupplierNewInvoiceForm";
import { AdminNewPageShell } from "@/components/admin/AdminNewPageShell";
import { adminCreateFailedMessage } from "@/lib/admin-create-failed-messages";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AdminNuevaFacturaProveedorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : undefined;
  const supabase = await createSupabaseServerClient();
  const { data: suppliers } = await supabase.from("suppliers").select("id,name").order("name");
  const list = suppliers ?? [];
  const issueDateDefault = new Date().toISOString().slice(0, 10);

  return (
    <AdminNewPageShell>
      <SupplierNewInvoiceHeader />

      {error ? (
        <p className="mb-6 text-[15px] text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)]">
          {error === "validation"
            ? "Revisa proveedor, fecha y al menos un producto con cantidad y precio unitario válidos."
            : error === "db"
              ? adminCreateFailedMessage("supplierInvoice")
              : "No se pudo completar la operación."}
        </p>
      ) : null}

      {list.length === 0 ? (
        <div className="text-sm text-zinc-600 border-t border-zinc-200 pt-5 dark:border-zinc-800">
          Primero crea un proveedor desde{" "}
          <Link href="/admin/proveedores/nuevo" className="font-medium text-zinc-900 underline">
            Nuevo proveedor
          </Link>
          .
        </div>
      ) : (
        <SupplierNewInvoiceForm issueDateDefault={issueDateDefault} suppliers={list} />
      )}
    </AdminNewPageShell>
  );
}
