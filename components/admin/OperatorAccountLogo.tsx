import Image from "next/image";
import { adminTenantLogoPath } from "@/lib/brand";

export function OperatorAccountLogo({
  src,
  name,
  size = 56,
  plateColor = "#18181B",
  fullColor = false,
}: {
  src: string;
  name: string;
  size?: 32 | 40 | 56 | 64;
  plateColor?: string;
  fullColor?: boolean;
}) {
  const box =
    size === 32
      ? "size-8 rounded-md"
      : size === 40
        ? "size-10 rounded-lg"
        : size === 64
          ? "size-16 rounded-xl"
          : "size-14 rounded-xl";
  const pad =
    fullColor
      ? "p-0"
      : size === 32 || size === 40
        ? "p-[14%]"
        : "p-[16%]";
  const tone = fullColor ? "" : "brightness-0 invert";

  // Sin logo propio se usaría el de otra cuenta: mejor la inicial.
  if (src === adminTenantLogoPath) {
    return (
      <span
        aria-hidden
        className={`flex ${box} shrink-0 items-center justify-center bg-[var(--admin-coral-mist)] text-heading font-medium text-[var(--admin-coral-hover)] dark:bg-zinc-800 dark:text-[#b79cf6]`}
      >
        {name.trim().charAt(0).toUpperCase()}
      </span>
    );
  }

  return (
    <span
      className={`relative block aspect-square ${box} shrink-0 overflow-hidden`}
      style={{ backgroundColor: plateColor }}
    >
      <Image
        src={src}
        alt={name}
        fill
        sizes={`${size}px`}
        unoptimized
        className={`bg-transparent object-contain ${tone} ${pad}`}
      />
    </span>
  );
}
