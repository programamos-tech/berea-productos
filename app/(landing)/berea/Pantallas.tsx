"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";

const PANTALLAS = [
  {
    nombre: "Reportes",
    src: "/landing/web/pantalla-reportes.webp",
    alt: "Reportes con los ingresos del día, los últimos 7 días y las últimas ventas",
  },
  {
    nombre: "Nueva factura",
    src: "/landing/web/pantalla-factura.webp",
    alt: "Una factura con los productos, el método de pago y el cambio",
  },
  {
    nombre: "Ventas",
    src: "/landing/web/pantalla-ventas.webp",
    alt: "Lista de ventas del día con cliente, pago, estado y total",
  },
];

const CAMBIO_MS = 4500;

/** Pantallas del sistema en el computador. Pasan solas hasta que la persona elige una. */
export function Pantallas() {
  const [actual, setActual] = useState(0);
  const [solas, setSolas] = useState(true);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !solas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        window.clearInterval(timer);
        if (e.isIntersecting) timer = window.setInterval(() => setActual((n) => (n + 1) % PANTALLAS.length), CAMBIO_MS);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearInterval(timer);
    };
  }, [solas]);

  return (
    <div className="pantallas" ref={ref} data-entra>
      <div className="pestanas" role="group" aria-label="Pantallas del sistema">
        {PANTALLAS.map((p, i) => (
          <button
            key={p.nombre}
            type="button"
            className="pestana"
            aria-pressed={i === actual}
            onClick={() => {
              setSolas(false);
              setActual(i);
            }}
          >
            {p.nombre}
          </button>
        ))}
      </div>
      <div className="pantalla-marco" onPointerDown={() => setSolas(false)}>
        {PANTALLAS.map((p, i) => (
          <img
            key={p.src}
            className={i === actual ? "activa" : undefined}
            src={p.src}
            alt={p.alt}
            aria-hidden={i !== actual}
            width={2000}
            height={1406}
            loading="lazy"
          />
        ))}
      </div>
    </div>
  );
}
