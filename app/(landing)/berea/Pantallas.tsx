"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";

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

/** Pantallas del sistema en el computador. */
export function Pantallas() {
  const [actual, setActual] = useState(0);
  const pantalla = PANTALLAS[actual];

  return (
    <div className="pantallas">
      <div className="pestanas" role="group" aria-label="Pantallas del sistema">
        {PANTALLAS.map((p, i) => (
          <button key={p.nombre} type="button" className="pestana" aria-pressed={i === actual} onClick={() => setActual(i)}>
            {p.nombre}
          </button>
        ))}
      </div>
      <div className="pantalla-marco">
        <img key={pantalla.src} src={pantalla.src} alt={pantalla.alt} width={2000} height={1406} loading="lazy" />
      </div>
    </div>
  );
}
