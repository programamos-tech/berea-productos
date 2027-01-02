import { NewSupplierForm, NewSupplierHeader } from "@/components/admin/NewSupplierForm";
import { AdminNewPageShell } from "@/components/admin/AdminNewPageShell";
import { adminCreateFailedMessage } from "@/lib/admin-create-failed-messages";

export const dynamic = "force-dynamic";

export default async function AdminNuevoProveedorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : undefined;

  return (
    <AdminNewPageShell>
      <NewSupplierHeader />

      {error ? (
        <p className="mb-6 text-[15px] text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)]">
          {error === "name"
            ? "Indica el nombre del proveedor."
            : adminCreateFailedMessage("supplier")}
        </p>
      ) : null}

      <NewSupplierForm />
    </AdminNewPageShell>
  );
}
