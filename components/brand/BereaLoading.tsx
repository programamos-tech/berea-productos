"use client";

import { useId } from "react";
import { createPortal } from "react-dom";
import { BRACKET_LEFT, BRACKET_RIGHT, WORD } from "@/components/brand/BereaLogo";

/** Grosor de la sombra sólida del logo, hacia abajo a la derecha. */
const DEPTH = Array.from({ length: 15 }, (_, i) => i * 3);

/** Logo en negativo con contorno y sombra sólida, en tres piezas que se animan. */
function BereaNegativeLogo({ className = "" }: { className?: string }) {
  const id = useId();
  const pieces = [
    { key: "left", fill: "#cfc2f8", shape: <polygon id={`${id}left`} points={BRACKET_LEFT} /> },
    { key: "right", fill: "#cfc2f8", shape: <polygon id={`${id}right`} points={BRACKET_RIGHT} /> },
    { key: "word", fill: "#fff", shape: <path id={`${id}word`} fillRule="evenodd" d={WORD} /> },
  ];
  return (
    <svg viewBox="405 826 1220 338" className={`overflow-visible ${className}`} aria-hidden>
      <defs>{pieces.map((piece) => <g key={piece.key}>{piece.shape}</g>)}</defs>
      {pieces.map(({ key }) => (
        <g key={key} className={`berea-loading-${key}`} fill="#171719" stroke="#171719" strokeWidth="36" strokeLinejoin="round">
          {DEPTH.map((d) => (
            <use key={d} href={`#${id}${key}`} x={d} y={d} />
          ))}
        </g>
      ))}
      {pieces.map(({ key, fill }) => (
        <use key={key} href={`#${id}${key}`} fill={fill} className={`berea-loading-${key}`} />
      ))}
    </svg>
  );
}

/** Pantalla de carga a todo color. Sirve también antes de que cargue el panel. */
export function BereaLoadingScreen({ label }: { label?: string }) {
  return (
    <div
      className="berea-loading fixed inset-0 z-[300] flex flex-col items-center justify-center gap-9 overflow-hidden bg-[#7a4fe0] px-8"
      role="status"
      aria-live="assertive"
      aria-busy="true"
      aria-label={label ? `Cargando ${label}` : "Cargando Berea"}
    >
      <span className="berea-loading-stripes" aria-hidden />
      <span className="berea-loading-dots left-0 top-0" aria-hidden />
      <span className="berea-loading-dots bottom-0 right-0 rotate-180" aria-hidden />
      <BereaNegativeLogo className="relative w-full max-w-[19rem] sm:max-w-[24rem]" />
      <div className="relative flex max-w-full flex-col items-center gap-4" aria-hidden>
        <span className="berea-loading-bar" />
        {label ? (
          <p className="max-w-full truncate text-heading font-medium text-white">{label}</p>
        ) : null}
      </div>
    </div>
  );
}

/** La misma pantalla encima del panel, al cambiar de sucursal o de cuenta. */
export function BereaLoading({ label }: { label: string }) {
  if (typeof document === "undefined") return null;
  return createPortal(<BereaLoadingScreen label={label} />, document.body);
}
