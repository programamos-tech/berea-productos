import { AdminBackLink } from "@/components/admin/AdminBackLink";
import { AdminNewPageShell } from "@/components/admin/AdminNewPageShell";
import { KitForm } from "@/components/admin/KitForm";
import { panelStrongClass } from "@/lib/panel-styles";
import { requireAdminPermission } from "@/lib/require-admin-permission";

export default async function AdminNewKitPage() {
  await requireAdminPermission("kits_gestionar");

  return (
    <AdminNewPageShell>
      <AdminBackLink href="/admin/kits">Kits</AdminBackLink>
      <h1 className={`mb-5 text-title font-medium ${panelStrongClass}`}>
        Nuevo kit
      </h1>
      <KitForm />
    </AdminNewPageShell>
  );
}
