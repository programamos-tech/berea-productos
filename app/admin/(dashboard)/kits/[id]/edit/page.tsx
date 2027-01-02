import { AdminBackLink } from "@/components/admin/AdminBackLink";
import { notFound } from "next/navigation";
import { deleteKitAction } from "@/app/actions/admin/kits";
import { KitForm } from "@/components/admin/KitForm";
import { fetchKitWithItems } from "@/lib/load-product-kits";
import { kitFormErrorMessage } from "@/lib/kit-form-errors";
import { loadAdminPermissions } from "@/lib/load-admin-permissions";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminEditKitPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : undefined;
  const saved = sp.saved === "1";
  const banner = kitFormErrorMessage(error);
  const supabase = await createSupabaseServerClient();
  const kit = await fetchKitWithItems(supabase, id);
  if (!kit) notFound();

  const perm = await loadAdminPermissions();
  const canEdit = Boolean(perm?.permissions.kits_gestionar);

  const crumb =
    kit.name.trim().length > 40
      ? `${kit.name.trim().slice(0, 39)}…`
      : kit.name.trim();

  return (
    <div className="flex w-full min-w-0 max-w-none flex-col gap-4">
      <header className="flex flex-wrap items-start justify-between gap-2 gap-y-2">
        <div className="min-w-0">
          <AdminBackLink href={`/admin/kits/${id}`}>{crumb}</AdminBackLink>
          <h1 className="text-[22px] font-medium leading-tight tracking-[-0.01em] text-zinc-900 sm:text-[28px] dark:text-zinc-100">
            Editar kit
          </h1>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {canEdit ? (
            <form action={deleteKitAction}>
              <input type="hidden" name="kit_id" value={kit.id} />
              <button
                type="submit"
                className="inline-flex items-center justify-center border border-zinc-300 bg-white font-medium text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)] hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950 dark:hover:bg-zinc-800 h-11 rounded-lg px-4 text-[15px] transition-colors"
              >
                Eliminar
              </button>
            </form>
          ) : null}
        </div>
      </header>

      {saved ? (
        <p className="text-[15px] text-[var(--admin-profit)] dark:text-[var(--admin-profit-dark)]">
          Cambios guardados.
        </p>
      ) : null}
      {banner ? (
        <p
          className="text-[15px] text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)]"
          role="alert"
        >
          {banner}
        </p>
      ) : null}

      <KitForm mode="edit" kit={kit} canEdit={canEdit} />
    </div>
  );
}
