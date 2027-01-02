import { AdminBackLink } from "@/components/admin/AdminBackLink";
import { CategoryCreateForm } from "@/components/admin/CategoryCreateForm";
import { AdminNewPageShell } from "@/components/admin/AdminNewPageShell";
import { adminCreateFailedMessage } from "@/lib/admin-create-failed-messages";

export default async function NewCategoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : undefined;

  return (
    <AdminNewPageShell className="space-y-6">
      <div>
        <AdminBackLink href="/admin/products?categories=1">Categorías</AdminBackLink>
        <h1 className="text-[22px] font-medium leading-tight tracking-[-0.01em] text-zinc-900 sm:text-[28px] dark:text-zinc-100">
          Nueva categoría
        </h1>
        <p className="mt-1 text-zinc-600">
          Un nombre claro ayuda a ordenar el catálogo.
        </p>
      </div>
      {error === "name" ? (
        <p className="text-[15px] text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)]">
          Ingresa un nombre.
        </p>
      ) : null}
      {error === "db" ? (
        <p className="text-[15px] text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)]">
          {adminCreateFailedMessage("category")}
        </p>
      ) : null}
      <CategoryCreateForm />
    </AdminNewPageShell>
  );
}
