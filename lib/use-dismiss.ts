import { useEffect, type RefObject } from "react";

/** Cierra un panel al tocar fuera o con Escape. `ignoreSelector` exceptúa portales. */
export function useDismiss(
  ref: RefObject<HTMLElement | null>,
  open: boolean,
  setOpen: (open: boolean) => void,
  ignoreSelector?: string,
): void {
  useEffect(() => {
    if (!open) return;
    const onDown = (ev: PointerEvent) => {
      const target = ev.target as Element;
      if (ref.current?.contains(target)) return;
      if (ignoreSelector && target.closest?.(ignoreSelector)) return;
      setOpen(false);
    };
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [ref, open, setOpen, ignoreSelector]);
}
