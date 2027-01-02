import Link from "next/link";
import { ChevronRight, LogIn } from "lucide-react";
import { OperatorAccountEnterButton } from "@/components/admin/OperatorAccountEnterButton";
import { PlatformAccountCell } from "@/components/admin/PlatformAccountCell";
import { StatusDot, type StatusDotTone } from "@/components/admin/StatusDot";
import { dayAndAge } from "@/lib/day-age";
import { panelMutedClass, panelStrongClass, panelThClass, panelWarnTextClass } from "@/lib/panel-styles";
import type { PlatformAccount } from "@/lib/platform-data";
import {
  platformCellClass,
  platformRowClass,
  platformTableClass,
  platformTheadClass,
} from "@/lib/platform-table";

/** Días sin vender para resaltar que una cuenta que sí vendía se quedó quieta. */
const QUIET_DAYS = 7;

export const ACCOUNT_STATUS: Record<
  PlatformAccount["status"],
  { tone: StatusDotTone; label: string }
> = {
  active: { tone: "green", label: "Activa" },
  trial: { tone: "amber", label: "En prueba" },
  suspended: { tone: "red", label: "Suspendida" },
};

export function PlatformAccountsTable({
  accounts,
  today,
}: {
  accounts: PlatformAccount[];
  today: string;
}) {
  return (
    <table className={platformTableClass}>
      <thead className={platformTheadClass}>
        <tr>
          <th scope="col" className={`${panelThClass} w-[36%]`}>Cuenta</th>
          <th scope="col" className={panelThClass}>Ventas en 30 días</th>
          <th scope="col" className={panelThClass}>Última venta</th>
          <th scope="col" className={panelThClass}>Estado</th>
          <th scope="col" className={panelThClass}>
            <span className="sr-only">Acciones</span>
          </th>
        </tr>
      </thead>
      <tbody className="max-md:block">
        {accounts.map((account) => {
          const last = dayAndAge(account.lastSaleAt, today);
          const quiet = Boolean(last && last.days >= QUIET_DAYS && !account.sandbox);
          const { tone, label } = ACCOUNT_STATUS[account.status];
          return (
            <tr key={account.id} className={platformRowClass}>
              <td className={platformCellClass}>
                <PlatformAccountCell account={account} />
              </td>
              <td
                className={`${platformCellClass} text-body tabular-nums max-md:hidden ${account.sales30d > 0 ? panelStrongClass : panelMutedClass}`}
              >
                {account.sales30d > 0 ? account.sales30d.toLocaleString("es-CO") : "Ninguna"}
              </td>
              <td
                className={`${platformCellClass} whitespace-nowrap text-body max-md:order-3 max-md:text-caption ${quiet ? panelWarnTextClass : panelMutedClass}`}
              >
                <span className="md:hidden">Última venta: </span>
                {last?.ago ?? "Nunca"}
              </td>
              <td
                className={`${platformCellClass} text-body max-md:order-4 max-md:text-caption ${panelStrongClass}`}
              >
                <StatusDot tone={tone}>{label}</StatusDot>
              </td>
              <td className="align-middle md:py-2">
                <div className="flex items-center justify-end">
                  {account.canEnter ? (
                    <OperatorAccountEnterButton
                      row={account}
                      className="inline-flex size-11 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-50 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                    >
                      <LogIn className="size-[18px]" strokeWidth={1.75} aria-hidden />
                    </OperatorAccountEnterButton>
                  ) : null}
                  <Link
                    href={`/admin/cuentas/${account.id}`}
                    aria-label={`Ver ${account.tradeName}`}
                    className="inline-flex h-11 w-7 items-center justify-end text-zinc-400 max-md:hidden"
                  >
                    <ChevronRight className="size-4" strokeWidth={1.75} aria-hidden />
                  </Link>
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
