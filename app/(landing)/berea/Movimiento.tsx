"use client";

import { useEffect } from "react";

/**
 * Da vida a la landing: [data-entra] aparece una vez al llegar y [data-vivo] se mueve solo mientras está en pantalla.
 * Sin JavaScript o con movimiento reducido todo queda visible y quieto.
 */
export function Movimiento() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".bl");
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const entrada = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("visto");
          entrada.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.1 },
    );
    const vivo = new IntersectionObserver(
      (entries) => {
        for (const e of entries) e.target.classList.toggle("en-vista", e.isIntersecting);
      },
      { rootMargin: "80px 0px" },
    );

    // Cada escena se muestra cuando ya tiene todas sus partes, para que no se arme a pedazos.
    const carga = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          carga.unobserve(e.target);
          const partes = [...e.target.querySelectorAll("img")].map((img) => {
            img.loading = "eager";
            return img.decode().catch(() => {});
          });
          void Promise.all(partes).then(() => e.target.classList.add("lista"));
        }
      },
      { rootMargin: "900px 0px" },
    );
    root.querySelectorAll(".escena").forEach((el) => carga.observe(el));

    const entran = [...root.querySelectorAll<HTMLElement>("[data-entra], .escena")];
    // Lo que ya está en pantalla al cargar no se esconde, para que no parpadee.
    for (const el of entran) {
      if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("visto");
      else entrada.observe(el);
    }
    root.querySelectorAll("[data-vivo]").forEach((el) => vivo.observe(el));
    root.classList.add("con-movimiento");

    return () => {
      entrada.disconnect();
      vivo.disconnect();
      carga.disconnect();
      root.classList.remove("con-movimiento");
    };
  }, []);

  return null;
}
