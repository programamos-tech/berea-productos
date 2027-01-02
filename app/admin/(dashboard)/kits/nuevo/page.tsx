import { AdminBackLink } from "@/components/admin/AdminBackLink";
import { KitForm } from "@/components/admin/KitForm";
import { AdminNewPageShell } from "@/components/admin/AdminNewPageShell";
import { kitFormErrorMessage } from "@/lib/kit-form-errors";
import { requireAdminPermission } from "@/lib/require-admin-permission";

export default async function AdminNewKitPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminPermission("kits_gestionar");
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : undefined;
  const banner = kitFormErrorMessage(error);

  return (
    <AdminNewPageShell className="space-y-6">
      <div>
        <AdminBackLink href="/admin/kits">Kits</AdminBackLink>
        <h1 className="text-[22px] font-medium leading-tight tracking-[-0.01em] text-zinc-900 sm:text-[28px] dark:text-zinc-100">Nuevo kit</h1>
      </div>
      {banner ? (
        <p
          className="text-[15px] text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)]"
          role="alert"
        >
          {banner}
        </p>
      ) : null}
      <KitForm mode="create" canEdit />
    </AdminNewPageShell>
  );
}
