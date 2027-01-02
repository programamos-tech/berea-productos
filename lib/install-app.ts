"use client";

import { useSyncExternalStore } from "react";

/** Instalar Berea en el teléfono o la tableta. iPhone y iPad no dejan hacerlo con un botón. */

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

declare global {
  interface Window {
    /** Lo guarda el script del layout: puede llegar antes de que cargue React. */
    __bereaInstall?: InstallEvent | null;
  }
}

export type InstallDevice = "iphone" | "ipad" | "android";

type InstallState = {
  /** Nulo: ya está instalada o aquí no se puede. */
  device: InstallDevice | null;
  /** La persona cerró el aviso hace poco. */
  dismissed: boolean;
  /** Ventana con los pasos de iPhone y iPad. */
  stepsOpen: boolean;
};

const DISMISSED_KEY = "berea-install-dismissed";
const DISMISS_DAYS = 30;
const NONE: InstallState = { device: null, dismissed: true, stepsOpen: false };

let state = NONE;
let started = false;
const listeners = new Set<() => void>();

function set(patch: Partial<InstallState>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

function detectDevice(): InstallDevice | null {
  const ua = navigator.userAgent;
  const installed =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (installed) return null;
  // El iPad se presenta como Mac; se reconoce porque tiene pantalla táctil.
  const ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (ipad || /iPhone/.test(ua)) {
    // Dentro de WhatsApp o Instagram no existe «Agregar a inicio».
    if (!/Safari\//.test(ua)) return null;
    return ipad ? "ipad" : "iphone";
  }
  return /Android/.test(ua) && window.__bereaInstall ? "android" : null;
}

function recentlyDismissed(): boolean {
  try {
    const at = Number(localStorage.getItem(DISMISSED_KEY));
    return at > 0 && Date.now() - at < DISMISS_DAYS * 86_400_000;
  } catch {
    return false;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!started) {
    started = true;
    const refresh = () => set({ device: detectDevice() });
    window.addEventListener("beforeinstallprompt", refresh);
    window.addEventListener("appinstalled", () => {
      window.__bereaInstall = null;
      set(NONE);
    });
    set({ device: detectDevice(), dismissed: recentlyDismissed() });
  }
  return () => {
    listeners.delete(listener);
  };
}

export function useInstallApp(): InstallState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => NONE,
  );
}

export function dismissInstallApp() {
  try {
    localStorage.setItem(DISMISSED_KEY, String(Date.now()));
  } catch {
    // Sin almacenamiento: se cierra solo por esta visita.
  }
  set({ dismissed: true, stepsOpen: false });
}

export function closeInstallSteps() {
  set({ stepsOpen: false });
}

/** Android instala de una vez; iPhone y iPad muestran los pasos. */
export async function startInstallApp() {
  const event = window.__bereaInstall;
  if (!event) {
    set({ stepsOpen: true });
    return;
  }
  // El navegador solo deja usar cada permiso una vez.
  window.__bereaInstall = null;
  await event.prompt();
  const { outcome } = await event.userChoice;
  if (outcome === "dismissed") dismissInstallApp();
  set({ device: null });
}
