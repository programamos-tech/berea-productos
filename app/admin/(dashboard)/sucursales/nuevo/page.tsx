import { AdminBackLink } from "@/components/admin/AdminBackLink";
import { BranchForm } from "@/components/admin/BranchForm";
import { requireAdminPermission } from "@/lib/require-admin-permission";

export default async function NewBranchPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireAdminPermission("sucursales_gestionar");
  const { error } = await searchParams;
  const errorMessage =
    error === "logo"
      ? "El logo debe ser JPG, PNG, WebP o AVIF y pesar máximo 3 MB."
      : error === "logo_upload"
        ? "No fue posible subir el logo. Intenta nuevamente."
        : error === "duplicate"
          ? "Ya existe una sucursal con ese código."
          : error
            ? "Revisa la información e intenta nuevamente."
            : null;
  return (
    <div className="space-y-5">
      <div>
        <AdminBackLink href="/admin/sucursales">Sucursales</AdminBackLink>
        <h1 className="text-[22px] font-medium leading-tight tracking-[-0.01em] text-zinc-900 sm:text-[28px] dark:text-zinc-100">Nueva sucursal</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Empezará con inventario en cero y el catálogo compartido.
        </p>
      </div>
      {errorMessage ? (
        <p className="w-full max-w-2xl text-[15px] text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)]">
          {errorMessage}
        </p>
      ) : null}
      <BranchForm />
    </div>
  );
}
