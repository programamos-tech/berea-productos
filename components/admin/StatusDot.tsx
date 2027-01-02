import type { ReactNode } from "react";

export const STATUS_DOT_CLASS = {
  green: "bg-[#2a9a7c]",
  amber: "bg-[#d9920a]",
  red: "bg-[#c4565c]",
  gray: "bg-[#a8a4b3]",
} as const;

export type StatusDotTone = keyof typeof STATUS_DOT_CLASS;

/** Estado del panel: punto de color y palabra, sin recuadro. */
export function StatusDot({
  tone,
  children,
}: {
  tone: StatusDotTone;
  children: ReactNode;
}) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span
        className={`size-[7px] shrink-0 rounded-full ${STATUS_DOT_CLASS[tone]}`}
        aria-hidden
      />
      {children}
    </span>
  );
}
