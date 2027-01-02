"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  setTenantAccountModuleAction,
  setTenantSuspendedAction,
  setTenantUserActiveAction,
} from "@/app/actions/admin/platform-accounts";
import { PanelModal } from "@/components/admin/PanelModal";
import { PanelSwitch } from "@/components/admin/SettingsSwitchRow";
import {
  panelErrorTextClass,
  panelMutedClass,
  panelPrimaryBtnClass,
  panelRowClass,
  panelSecondaryBtnClass,
  panelStrongClass,
} from "@/lib/panel-styles";

/** Interruptor que se mueve al tocarlo y vuelve atrás si no se pudo guardar. */
function useSwitch(checked: boolean, save: (next: boolean) => Promise<{ ok: boolean }>) {
  const router = useRouter();
  const [shown, setShown] = useState(checked);
  const [seen, setSeen] = useState(checked);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  if (seen !== checked) {
    setSeen(checked);
    setShown(checked);
  }
  async function toggle() {
    const next = !shown;
    setShown(next);
    setPending(true);
    setFailed(false);
    let ok = false;
    try {
      ok = (await save(next)).ok;
    } catch {
      ok = false;
    }
    if (ok) router.refresh();
    else {
      setShown(!next);
      setFailed(true);
    }
    setPending(false);
  }
  return { shown, pending, failed, toggle };
}

function SwitchItem({
  title,
  checked,
  save,
}: {
  title: string;
  checked: boolean;
  save: (next: boolean) => Promise<{ ok: boolean }>;
}) {
  const { shown, pending, failed, toggle } = useSwitch(checked, save);
  return (
    <li className={`flex items-center justify-between gap-5 py-3 ${panelRowClass}`}>
      <div className="min-w-0">
        <p className={`break-words text-body ${shown ? panelStrongClass : panelMutedClass}`}>
          {title}
        </p>
        {failed ? (
          <p role="alert" className={`text-caption ${panelErrorTextClass}`}>
            No se guardó. Inténtalo otra vez.
          </p>
        ) : null}
      </div>
      <PanelSwitch label={title} checked={shown} disabled={pending} onToggle={() => void toggle()} />
    </li>
  );
}

/** Enciende o apaga el acceso de una persona, dentro de una tabla. */
export function UserAccessSwitch({
  tenantId,
  profileId,
  name,
  active,
}: {
  tenantId: string;
  profileId: string;
  name: string;
  active: boolean;
}) {
  const { shown, pending, failed, toggle } = useSwitch(active, (next) =>
    setTenantUserActiveAction(tenantId, profileId, next),
  );
  return (
    <div className="flex items-center justify-end gap-3">
      {failed ? (
        <span role="alert" className={`text-caption ${panelErrorTextClass}`}>
          No se guardó
        </span>
      ) : null}
      <PanelSwitch
        label={`Acceso de ${name}`}
        checked={shown}
        disabled={pending}
        onToggle={() => void toggle()}
      />
    </div>
  );
}

/** Módulos de una cuenta, en una ventana. */
export function AccountModulesButton({
  tenantId,
  tradeName,
  modules,
}: {
  tenantId: string;
  tradeName: string;
  modules: { id: string; label: string; enabled: boolean }[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`Cambiar los módulos de ${tradeName}`}
        onClick={() => setOpen(true)}
        className={`${panelSecondaryBtnClass} px-4 max-md:w-full`}
      >
        Cambiar
      </button>
      {open ? (
        <PanelModal
          title={`Módulos de ${tradeName}`}
          onClose={() => setOpen(false)}
          description={
            <p className={`mt-1 text-body ${panelMutedClass}`}>
              Cada cambio se guarda al tocarlo. Los apagados se siguen viendo en su menú,
              con la opción de adquirirlos.
            </p>
          }
        >
          <ul role="list">
            {modules.map((mod) => (
              <SwitchItem
                key={mod.id}
                title={mod.label}
                checked={mod.enabled}
                save={(next) => setTenantAccountModuleAction(tenantId, mod.id, next)}
              />
            ))}
          </ul>
        </PanelModal>
      ) : null}
    </>
  );
}

/** Suspender pide confirmación; activar, no. */
export function SuspendAccountButton({
  tenantId,
  tradeName,
  suspended,
}: {
  tenantId: string;
  tradeName: string;
  suspended: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function save(next: boolean) {
    setPending(true);
    setFailed(false);
    let ok = false;
    try {
      ok = (await setTenantSuspendedAction(tenantId, next)).ok;
    } catch {
      ok = false;
    }
    setPending(false);
    setFailed(!ok);
    if (ok) {
      setOpen(false);
      router.refresh();
    }
  }
  const error = failed ? (
    <p role="alert" className={`mt-2 text-body ${panelErrorTextClass}`}>
      No se pudo guardar. Inténtalo otra vez.
    </p>
  ) : null;

  if (suspended) {
    return (
      <div>
        <button
          type="button"
          disabled={pending}
          onClick={() => void save(false)}
          className={`${panelPrimaryBtnClass} h-11 w-full`}
        >
          {pending ? "Activando…" : "Activar la cuenta"}
        </button>
        {error}
      </div>
    );
  }
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={`min-h-11 text-body transition-colors hover:text-[var(--admin-loss)] dark:hover:text-[var(--admin-loss-dark)] ${panelMutedClass}`}
      >
        Suspender la cuenta
      </button>
      {open ? (
        <PanelModal
          title={`¿Suspender a ${tradeName}?`}
          onClose={pending ? () => {} : () => setOpen(false)}
          description={
            <p className={`mt-1 text-body ${panelMutedClass}`}>
              Nadie de su equipo podrá entrar al panel ni facturar hasta que la actives
              otra vez. Su información no se borra.
            </p>
          }
        >
          {error}
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => setOpen(false)}
              className={`${panelSecondaryBtnClass} px-4`}
            >
              Volver
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => void save(true)}
              className="inline-flex h-11 items-center justify-center rounded-lg bg-[#b3434a] px-4 text-body font-medium text-white transition-colors hover:bg-[#9c383f] disabled:opacity-50"
            >
              {pending ? "Suspendiendo…" : "Sí, suspender"}
            </button>
          </div>
        </PanelModal>
      ) : null}
    </>
  );
}
