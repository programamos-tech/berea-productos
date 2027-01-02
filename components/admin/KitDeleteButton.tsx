"use client";

import { useState } from "react";
import { deleteKitAction } from "@/app/actions/admin/kits";
import { AdminFormSubmitButton } from "@/components/admin/AdminFormSubmitButton";
import { PanelModal } from "@/components/admin/PanelModal";
import {
  panelMutedClass,
  panelSecondaryBtnClass,
} from "@/lib/panel-styles";

/** Botón «Eliminar» del kit, con confirmación. */
export function KitDeleteButton({
  kitId,
  kitName,
}: {
  kitId: string;
  kitName: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className={`${panelSecondaryBtnClass} px-4 !text-[var(--admin-loss)] dark:!text-[var(--admin-loss-dark)]`}
      >
        Eliminar
      </button>
      {open ? (
        <PanelModal
          title="¿Eliminar este kit?"
          onClose={() => setOpen(false)}
          description={
            <p className={`mt-1 text-body ${panelMutedClass}`}>
              «{kitName}» deja de venderse y no se puede recuperar. Sus productos
              siguen en el inventario.
            </p>
          }
        >
          <form action={deleteKitAction} className="flex justify-end gap-2">
            <input type="hidden" name="kit_id" value={kitId} />
            <button
              type="button"
              onClick={() => setOpen(false)}
              className={`${panelSecondaryBtnClass} px-4`}
            >
              Volver
            </button>
            <AdminFormSubmitButton
              pendingLabel="Eliminando…"
              className="inline-flex h-11 items-center justify-center rounded-lg bg-[#b3434a] px-4 text-body font-medium text-white transition-colors hover:bg-[#9c383f] disabled:opacity-50"
            >
              Sí, eliminar
            </AdminFormSubmitButton>
          </form>
        </PanelModal>
      ) : null}
    </>
  );
}
