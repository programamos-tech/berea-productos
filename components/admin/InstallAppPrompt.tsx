"use client";
/* eslint-disable @next/next/no-img-element -- Ícono local de la app. */

import { Share, SquarePlus, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { PanelModal } from "@/components/admin/PanelModal";
import {
  closeInstallSteps,
  dismissInstallApp,
  startInstallApp,
  useInstallApp,
  type InstallDevice,
} from "@/lib/install-app";
import {
  panelMutedClass,
  panelPrimaryBtnClass,
  panelRowClass,
  panelStrongClass,
} from "@/lib/panel-styles";

const DEVICE_LABEL: Record<InstallDevice, string> = {
  iphone: "tu iPhone",
  ipad: "tu iPad",
  android: "tu teléfono",
};

/** Aquí se factura: el aviso no tapa los botones. */
const QUIET_PATHS = ["/admin/ventas/nueva"];

function InstallSteps({ device }: { device: InstallDevice }) {
  const steps = [
    {
      key: "compartir",
      icon: <Share className="size-5" strokeWidth={1.75} aria-hidden />,
      title: "Toca Compartir",
      hint: `Está ${device === "ipad" ? "arriba a la derecha" : "abajo en la pantalla"}. Si no lo ves, toca primero los tres puntos.`,
    },
    {
      key: "agregar",
      icon: <SquarePlus className="size-5" strokeWidth={1.75} aria-hidden />,
      title: "Elige «Agregar a inicio»",
      hint: "Si no aparece, desliza la lista hacia abajo.",
    },
    {
      key: "listo",
      icon: <img src="/berea/app-192.png" alt="" className="size-7 rounded-md" />,
      title: "Toca «Agregar»",
      hint: "Abre Berea desde el ícono. La primera vez te pide iniciar sesión.",
    },
  ];
  return (
    <PanelModal title={`Instala Berea en ${DEVICE_LABEL[device]}`} onClose={closeInstallSteps}>
      <ol>
        {steps.map((step) => (
          <li key={step.key} className={`flex items-center gap-4 py-4 ${panelRowClass}`}>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[var(--admin-coral-mist)] text-[var(--admin-coral)] dark:bg-zinc-800 dark:text-[var(--admin-coral-soft)]">
              {step.icon}
            </span>
            <span className="min-w-0">
              <span className={`block text-body font-medium ${panelStrongClass}`}>{step.title}</span>
              <span className={`block text-caption ${panelMutedClass}`}>{step.hint}</span>
            </span>
          </li>
        ))}
      </ol>
      <button
        type="button"
        onClick={closeInstallSteps}
        className={`${panelPrimaryBtnClass} mt-3 h-11 w-full`}
      >
        Entendido
      </button>
    </PanelModal>
  );
}

/** Aviso para instalar Berea. Sale solo en teléfonos y tabletas que todavía no la tienen. */
export function InstallAppPrompt({ quiet = false }: { quiet?: boolean }) {
  const { device, dismissed, stepsOpen } = useInstallApp();
  const pathname = usePathname() || "";
  if (!device) return null;
  if (stepsOpen) return <InstallSteps device={device} />;
  if (dismissed || quiet || QUIET_PATHS.some((path) => pathname.startsWith(path))) return null;

  return (
    <aside
      aria-label="Instalar Berea"
      className="fixed inset-x-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px))] z-[45] flex items-center gap-3 rounded-lg border border-zinc-200 bg-white p-3 shadow-lg shadow-zinc-900/10 sm:left-auto sm:right-6 sm:w-[25rem] lg:bottom-6 print:hidden dark:border-zinc-700 dark:bg-zinc-900 dark:shadow-black/40"
    >
      <img src="/berea/app-192.png" alt="" className="size-11 shrink-0 rounded-[10px]" />
      <div className="min-w-0 flex-1">
        <p className={`text-body font-medium ${panelStrongClass}`}>
          Instala Berea
        </p>
        <p className={`text-caption ${panelMutedClass}`}>En {DEVICE_LABEL[device]}, como una app</p>
      </div>
      <button
        type="button"
        onClick={() => void startInstallApp()}
        className={`${panelPrimaryBtnClass} h-11 shrink-0 !px-4 !text-[15px]`}
      >
        Instalar
      </button>
      <button
        type="button"
        onClick={dismissInstallApp}
        aria-label="Ahora no"
        className={`-mx-1.5 inline-flex h-11 w-9 shrink-0 items-center justify-center rounded-lg hover:text-zinc-900 dark:hover:text-zinc-100 ${panelMutedClass}`}
      >
        <X className="size-5" strokeWidth={1.75} aria-hidden />
      </button>
    </aside>
  );
}
