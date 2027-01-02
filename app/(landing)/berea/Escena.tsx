/* eslint-disable @next/next/no-img-element */
import { Fragment, type CSSProperties } from "react";
import { ESCENAS, type Escena as DatosEscena, type Imagen } from "./escenas";

const DIR = "/landing/web/escenas";

function posicion(i: Imagen): CSSProperties {
  return { left: `${i.x}%`, top: `${i.y}%`, width: `${i.w}%` };
}

/** Ilustración de Berea armada por capas: cada parte entra y se mueve por su cuenta mientras está en pantalla. */
export function Escena({
  nombre,
  alt,
  className = "",
}: {
  nombre: keyof typeof ESCENAS;
  alt?: string;
  className?: string;
}) {
  const escena: DatosEscena = ESCENAS[nombre];
  return (
    <div
      className={`escena ${className}`}
      data-vivo
      style={{ "--razon": escena.ancho / escena.alto } as CSSProperties}
      {...(alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true })}
    >
      <div className="escena-lienzo">
        {escena.capas.map((c, i) => (
          <Fragment key={c.src}>
            <span
              className={c.fx ? `capa entra-${c.fx}` : "capa"}
              style={{ ...posicion(c), transformOrigin: c.o, animationDelay: c.fx ? `${((c.t ?? 0) * 0.55).toFixed(2)}s` : undefined }}
            >
              <span
                className={c.an ? `mueve ${c.an}` : undefined}
                style={c.an ? { transformOrigin: c.o, animationDelay: `${(-i * 0.7).toFixed(1)}s` } : undefined}
              >
                <img src={`${DIR}/${c.src}`} alt="" width={c.pw} height={c.ph} loading="lazy" decoding="async" />
                {c.ojos?.map((o) => (
                  <img
                    key={o.src}
                    className="ojos"
                    src={`${DIR}/${o.src}`}
                    alt=""
                    width={o.pw}
                    height={o.ph}
                    loading="lazy"
                    style={{ ...posicion(o), animationDelay: `${(-i * 1.3).toFixed(1)}s` }}
                  />
                ))}
              </span>
            </span>
            {/* El pedido que va de un punto a otro pasa por debajo de los círculos. */}
            {nombre === "analizar" && i === 0 && <span className="recorrido" />}
          </Fragment>
        ))}
      </div>
    </div>
  );
}
