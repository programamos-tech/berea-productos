import { notFound } from "next/navigation";
import { AdminBackLink } from "@/components/admin/AdminBackLink";
import { KitDeleteButton } from "@/components/admin/KitDeleteButton";
import { KitForm } from "@/components/admin/KitForm";
import { fetchKitWithItems } from "@/lib/load-product-kits";
import { panelStrongClass } from "@/lib/panel-styles";
import { requireAdminPermission } from "@/lib/require-admin-permission";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminEditKitPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminPermission("kits_gestionar");
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const kit = await fetchKitWithItems(supabase, id);
  if (!kit) notFound();

  return (
    <div className="w-full min-w-0">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <AdminBackLink href={`/admin/kits/${id}`}>{kit.name}</AdminBackLink>
          <h1 className={`text-title font-medium ${panelStrongClass}`}>
            Editar kit
          </h1>
        </div>
        <KitDeleteButton kitId={id} kitName={kit.name} />
      </div>
      <KitForm kit={kit} />
    </div>
  );
}
