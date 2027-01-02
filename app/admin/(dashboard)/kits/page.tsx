import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { KitsTable, type KitsTableRow } from "@/components/admin/KitsTable";
import { StatusDot } from "@/components/admin/StatusDot";
import { AdminModuleHeader } from "@/components/admin/AdminModuleHeader";
import { InventorySubnav } from "@/components/admin/InventorySubnav";
import { storagePublicObjectUrl } from "@/lib/storage-public-url";
import { fetchKitsForAdminList } from "@/lib/load-product-kits";
import {
  maxKitsAvailableFromItems,
  resolveKitSalePriceCents,
} from "@/lib/product-kits";
import { isAccountModuleEnabled } from "@/lib/admin-account-modules";
import { loadAdminPermissions } from "@/lib/load-admin-permissions";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  adminToolbarBtnBaseClass,
  adminToolbarBtnIdleClass,
  adminToolbarIconBtnClass,
} from "@/lib/admin-ui";
import { panelLinkClass, panelMutedClass, panelStrongClass } from "@/lib/panel-styles";

export const dynamic = "force-dynamic";

export default async function AdminKitsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [perm, kits] = await Promise.all([
    loadAdminPermissions(),
    createSupabaseServerClient().then((supabase) =>
      fetchKitsForAdminList(supabase),
    ),
  ]);
  const canEdit = Boolean(perm?.permissions.kits_gestionar);
  const canSeeProducts = Boolean(perm?.permissions.inventario_ver);
  const sp = await searchParams;
  const notice =
    sp.created === "1"
      ? "Kit creado."
      : sp.deleted === "1"
        ? "Kit eliminado."
        : null;

  const rows: KitsTableRow[] = kits.map((kit) => {
    const items = kit.items ?? [];
    return {
      id: kit.id,
      name: kit.name,
      imageUrl: storagePublicObjectUrl(kit.image_path),
      itemsCount: items.length,
      priceCents: resolveKitSalePriceCents(kit, items, "pos"),
      buildable: maxKitsAvailableFromItems(items, "pos"),
      published: Boolean(kit.is_published),
    };
  });

  return (
    <div className="flex w-full min-w-0 max-w-none flex-col gap-4">
      <AdminModuleHeader
        compactOnPhone
        icon="kits"
        title="Kits"
        branchName={perm?.branchContext?.active.name}
        subtitle="Varios productos a un solo precio"
        actions={
          <>
            <Link
              href="/admin/kits"
              className={adminToolbarIconBtnClass}
              title="Recargar listado"
              aria-label="Actualizar"
            >
              <RefreshCw
                className="size-4 shrink-0"
                strokeWidth={2.25}
                aria-hidden
              />
            </Link>
            {canEdit ? (
              <Link
                href="/admin/kits/nuevo"
                className={`${adminToolbarBtnBaseClass} ${adminToolbarBtnIdleClass} max-sm:hidden`}
              >
                + Nuevo kit
              </Link>
            ) : null}
          </>
        }
      />

      <InventorySubnav
        active="kits"
        showProducts={canSeeProducts}
        showKits
        showTransfers={
          isAccountModuleEnabled(perm?.disabledModules ?? [], "traslados") &&
          (canSeeProducts || Boolean(perm?.permissions.stock_transferir))
        }
      />

      {notice ? (
        <p role="status" className={`text-body ${panelStrongClass}`}>
          <StatusDot tone="green">{notice}</StatusDot>
        </p>
      ) : null}

      <section className="mt-2">
        {rows.length === 0 ? (
          <div className="py-16 text-center">
            <p className={`text-body ${panelMutedClass}`}>Todavía no hay kits.</p>
            {canEdit ? (
              <Link
                href="/admin/kits/nuevo"
                className={`mt-2 inline-flex min-h-11 items-center text-body ${panelLinkClass}`}
              >
                Crear el primero
              </Link>
            ) : null}
          </div>
        ) : (
          <KitsTable rows={rows} />
        )}
      </section>
    </div>
  );
}
