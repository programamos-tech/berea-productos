import Link from "next/link";
import { OperatorAccountLogo } from "@/components/admin/OperatorAccountLogo";
import { panelMutedClass, panelStrongClass } from "@/lib/panel-styles";
import type { PlatformAccount } from "@/lib/platform-data";

/** Primera columna de las tablas por cuenta: logo, negocio y una línea debajo. */
export function PlatformAccountCell({
  account,
  href = `/admin/cuentas/${account.id}`,
  hint = account.holderName,
}: {
  account: PlatformAccount;
  href?: string;
  hint?: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-coral)]/50"
    >
      <OperatorAccountLogo
        src={account.logoSrc}
        name={account.tradeName}
        size={40}
        plateColor={account.plateColor}
        fullColor={account.logoFullColor}
      />
      <span className="min-w-0">
        <span className={`block break-words text-body font-medium ${panelStrongClass}`}>
          {account.tradeName}
        </span>
        <span className={`block break-words text-caption ${panelMutedClass}`}>{hint}</span>
      </span>
    </Link>
  );
}
