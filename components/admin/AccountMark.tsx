import Image from "next/image";
import { BereaLogo } from "@/components/brand/BereaLogo";

export type AccountBrand = {
  name: string;
  logoSrc: string;
  plateColor: string;
  logoFullColor?: boolean;
  logoOnWhite?: boolean;
};

/**
 * Logo de la cuenta en el menú y la barra superior.
 * Si se lee sobre blanco va sin recuadro; si no, en una placa pequeña con su color.
 * En modo oscuro los logos sin recuadro llevan placa blanca para que se sigan leyendo.
 */
export function AccountMark({
  account,
  className = "h-11 w-28",
}: {
  account: AccountBrand;
  className?: string;
}) {
  // Las cuentas de Berea llevan el logo actual, que además se anima.
  if (account.logoSrc.endsWith("/logo-berea.png")) {
    return (
      <span className={`flex shrink-0 items-center justify-center ${className}`}>
        <BereaLogo
          accent
          animated
          className="w-[88%] text-zinc-900 dark:text-white [&]:h-auto"
        />
      </span>
    );
  }
  const bare = Boolean(account.logoOnWhite);
  return (
    <span
      className={`relative block shrink-0 overflow-hidden rounded-lg ${bare ? "dark:bg-white" : ""} ${className}`}
      style={bare ? undefined : { backgroundColor: account.plateColor }}
    >
      <Image
        src={account.logoSrc}
        alt={account.name}
        fill
        sizes="112px"
        unoptimized
        className={[
          "object-contain",
          bare ? "dark:p-1.5" : "p-1.5",
          bare || account.logoFullColor ? "" : "brightness-0 invert",
        ].join(" ")}
      />
    </span>
  );
}
