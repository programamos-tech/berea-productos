"use client";

import { useState } from "react";
import { WhatsAppIcon } from "./WhatsAppIcon";

const MODULOS = [
  { nombre: "Ventas y caja", dato: "$4.860.000", nota: "vendidos hoy" },
  { nombre: "Inventario", dato: "3 productos", nota: "por agotarse" },
  { nombre: "Créditos", dato: "$1.200.000", nota: "por cobrar" },
  { nombre: "Varias tiendas", dato: "3 tiendas", nota: "Centro, Norte y Sur" },
  { nombre: "Traslados", dato: "2 en camino", nota: "de Centro a Norte" },
  { nombre: "Catálogo en línea", dato: "4 pedidos", nota: "nuevos" },
  { nombre: "Proveedores", dato: "$850.000", nota: "por pagar" },
  { nombre: "Gastos", dato: "$320.000", nota: "hoy" },
];

const ULTIMAS_VENTAS = [
  ["Carlos Pérez", "$385.000"],
  ["Cliente mostrador", "$45.000"],
  ["Diana Mercado", "$620.000"],
  ["Jorge Salgado", "$540.000"],
];

/** El comerciante arma una vista de ejemplo de su sistema y la pide por WhatsApp con el mensaje ya escrito. */
export function TuSistema({ whatsappUrl }: { whatsappUrl: string }) {
  const [nombre, setNombre] = useState("");
  const [elegidos, setElegidos] = useState(() => MODULOS.slice(0, 4).map((m) => m.nombre));
  // Solo se anima lo que la persona agrega, no lo que ya venía puesto.
  const [tocado, setTocado] = useState(false);

  const activos = MODULOS.filter((m) => elegidos.includes(m.nombre));
  const negocio = nombre.trim();
  const marca = negocio || "Tu negocio";
  const mensaje =
    `Hola, quiero un sistema a la medida${negocio ? ` para ${negocio}` : ""}.` +
    (activos.length ? ` Necesito: ${activos.map((m) => m.nombre.toLowerCase()).join(", ")}.` : "");

  const alternar = (modulo: string) => {
    setTocado(true);
    setElegidos((prev) => (prev.includes(modulo) ? prev.filter((x) => x !== modulo) : [...prev, modulo]));
  };

  return (
    <div className="wrap tuyo-grid">
      <div className="tuyo-copy">
        <h2 className="h2" data-entra>Construimos el que tu negocio necesita</h2>
        <p className="texto">Toca lo que usas y mira cómo va quedando el tuyo.</p>
        <label className="campo">
          ¿Cómo se llama tu negocio?
          <input
            type="text"
            maxLength={22}
            autoComplete="organization"
            placeholder="Escribe el nombre"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
          />
        </label>
        <div className="opciones" role="group" aria-label="Lo que necesita tu negocio">
          {MODULOS.map((m) => (
            <button
              key={m.nombre}
              type="button"
              className="opcion"
              aria-pressed={elegidos.includes(m.nombre)}
              onClick={() => alternar(m.nombre)}
            >
              {m.nombre}
            </button>
          ))}
        </div>
        <p className="extra">¿Necesitas algo que no está aquí? También lo construimos.</p>
        <a
          className="btn btn-negro"
          href={`${whatsappUrl}?text=${encodeURIComponent(mensaje)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <WhatsAppIcon /> Pedir este sistema
        </a>
      </div>

      <div className="vista" data-entra>
        <div className={tocado ? "vista-marco tocado" : "vista-marco"} role="img" aria-label={`Vista de ejemplo del sistema de ${marca} con lo que elegiste`}>
          <div className="vista-pantalla">
            <div className="vista-menu">
              <strong className="vista-marca">{marca}</strong>
              {activos.map((m, i) => (
                <span key={m.nombre} className={i === 0 ? "vista-item activo" : "vista-item"}>
                  {m.nombre}
                </span>
              ))}
              <span className="vista-firma">Powered by &lt;berea&gt;</span>
            </div>
            <div className="vista-cuerpo">
              <strong className="vista-marca solo-cel">{marca}</strong>
              <span className="vista-titulo">Así va tu negocio hoy</span>
              <div className="vista-tarjetas">
                {activos.map((m) => (
                  <div key={m.nombre} className="tarjeta">
                    <span className="tarjeta-nombre">{m.nombre}</span>
                    <span>
                      <strong>{m.dato}</strong>
                      <small>{m.nota}</small>
                    </span>
                  </div>
                ))}
              </div>
              {elegidos.includes("Ventas y caja") && (
                <div className="ultimas">
                  <span className="ultimas-titulo">Últimas ventas</span>
                  {ULTIMAS_VENTAS.map(([cliente, total]) => (
                    <div key={cliente} className="ultima">
                      <span>{cliente}</span>
                      <strong>{total}</strong>
                    </div>
                  ))}
                </div>
              )}
              {activos.length === 0 && <p>Toca una opción para empezar.</p>}
            </div>
          </div>
        </div>
        <p className="vista-nota">Vista con datos de ejemplo. El tuyo lo diseñamos contigo.</p>
      </div>
    </div>
  );
}
