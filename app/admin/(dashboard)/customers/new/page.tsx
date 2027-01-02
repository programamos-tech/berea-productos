import { CustomerForm, CustomerFormHeader } from "@/components/admin/CustomerForm";
import { AdminNewPageShell } from "@/components/admin/AdminNewPageShell";
import { adminCreateFailedMessage } from "@/lib/admin-create-failed-messages";
import { requireAdminPermission } from "@/lib/require-admin-permission";

export default async function NewCustomerPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; return?: string }>;
}) {
  await requireAdminPermission("clientes_crear");
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : undefined;
  const returnTo =
    typeof sp.return === "string" && sp.return.startsWith("/admin/")
      ? sp.return
      : undefined;

  const errorMessage = !error
    ? null
    : error === "name"
      ? "El nombre es obligatorio."
      : error === "duplicate_email"
        ? "Ya existe un cliente con ese correo electrónico."
        : error === "duplicate_document"
          ? "Ya existe un cliente con esa cédula o documento."
          : error === "addresses_invalid"
            ? "Los datos de dirección no son válidos. Recarga la página e intenta de nuevo."
            : error === "wholesale_required"
              ? "Para un mayorista completa el NIT, un correo válido y el teléfono."
              : adminCreateFailedMessage("customer");

  return (
    <AdminNewPageShell>
      <CustomerFormHeader
        title="Nuevo cliente"
        backHref="/admin/customers"
        backLabel="Clientes"
        error={errorMessage}
      />
      <CustomerForm returnTo={returnTo} />
    </AdminNewPageShell>
  );
}
