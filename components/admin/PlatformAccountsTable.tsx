import Link from "next/link";
import { ChevronRight, LogIn } from "lucide-react";
import { OperatorAccountEnterButton } from "@/components/admin/OperatorAccountEnterButton";
import { OperatorAccountLogo } from "@/components/admin/OperatorAccountLogo";
import { StatusDot, type StatusDotTone } from "@/components/admin/StatusDot";
import { dayAndAge } from "@/lib/day-age";
import { formatCop } from "@/lib/money";
import {
  panelMutedClass,
  panelRowClass,
  panelStrongClass,
  panelThClass,
} from "@/lib/panel-styles";
import type { PlatformAccount } from "@/lib/platform-data";

export type AccountPayment = { overdueCents: number; pendingCents: number };

const tdClass = "py-3.5 pr-5 align-middle";

function paymentState(
  account: PlatformAccount,
  payment: AccountPayment | undefined,
): { tone: StatusDotTone; label: string } {
  if (account.status === "suspended") return { tone: "red", label: "Suspendida" };
  if (payment?.overdueCents) {
    return { tone: "red", label: `Debe ${formatCop(payment.overdueCents)}` };
  }
  if (!account.plan) return { tone: "gray", label: "Sin mensualidad" };
  if (account.plan.paused) return { tone: "gray", label: "Cobros en pausa" };
  if (payment?.pendingCents) return { tone: "amber", label: "Por cobrar" };
  return { tone: "green", label: "Al día" };
}

function planLabel(account: PlatformAccount): string {
  if (!account.plan) return "—";
  return formatCop(account.plan.amountCents);
}

function billingDayLabel(account: PlatformAccount): string | null {
  if (!account.plan) return null;
  return account.plan.billingDay === 31 ? "Fin de mes" : `El ${account.plan.billingDay} de cada mes`;
}

function salesLabel(account: PlatformAccount): string {
  if (account.sales30d === 0) return "Sin ventas";
  return account.sales30d === 1 ? "1 venta" : `${account.sales30d.toLocaleString("es-CO")} ventas`;
}

export function PlatformAccountsTable({
  accounts,
  payments,
  today,
}: {
  accounts: PlatformAccount[];
  payments: Map<string, AccountPayment>;
  today: string;
}) {
  const lastSale = (account: PlatformAccount) => {
    const when = dayAndAge(account.lastSaleAt, today);
    return when ? `Última: ${when.ago.toLowerCase()}` : "Nunca ha vendido";
  };
  const logo = (account: PlatformAccount) => (
    <OperatorAccountLogo
      src={account.logoSrc}
      name={account.tradeName}
      size={40}
      plateColor={account.plateColor}
      fullColor={account.logoFullColor}
    />
  );
  const enter = (account: PlatformAccount) =>
    account.canEnter ? (
      <OperatorAccountEnterButton
        row={account}
        className="inline-flex size-11 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-50 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
      >
        <LogIn className="size-[18px]" strokeWidth={1.75} aria-hidden />
      </OperatorAccountEnterButton>
    ) : null;

  return (
    <>
      <ul role="list" className="md:hidden">
        {accounts.map((account) => {
          const state = paymentState(account, payments.get(account.id));
          return (
            <li key={account.id} className={`flex items-center gap-1 first:border-t-0 ${panelRowClass}`}>
              <Link
                href={`/admin/cuentas/${account.id}`}
                prefetch={false}
                className="flex min-w-0 flex-1 items-center gap-3.5 py-4"
              >
                {logo(account)}
                <span className="min-w-0 flex-1">
                  <span className={`block truncate text-body font-medium ${panelStrongClass}`}>
                    {account.tradeName}
                  </span>
                  <span className={`block truncate text-caption ${panelMutedClass}`}>
                    {salesLabel(account)}
                    {account.plan ? ` · ${planLabel(account)} al mes` : ""}
                  </span>
                  <span className={`mt-1 block text-caption ${panelStrongClass}`}>
                    <StatusDot tone={state.tone}>{state.label}</StatusDot>
                  </span>
                </span>
              </Link>
              {enter(account)}
            </li>
          );
        })}
      </ul>

      <table className="hidden w-full text-left md:table">
        <thead>
          <tr>
            <th scope="col" className={`${panelThClass} w-[34%]`}>Cuenta</th>
            <th scope="col" className={panelThClass}>Últimos 30 días</th>
            <th scope="col" className={panelThClass}>Mensualidad</th>
            <th scope="col" className={panelThClass}>Pago</th>
            <th scope="col" className={panelThClass}>
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {accounts.map((account) => {
            const state = paymentState(account, payments.get(account.id));
            const day = billingDayLabel(account);
            return (
              <tr key={account.id} className={panelRowClass}>
                <td className={tdClass}>
                  <Link
                    href={`/admin/cuentas/${account.id}`}
                    className="flex items-center gap-3.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-coral)]/50"
                  >
                    {logo(account)}
                    <span className="min-w-0">
                      <span className={`block break-words text-body font-medium ${panelStrongClass}`}>
                        {account.tradeName}
                      </span>
                      <span className={`block break-words text-caption ${panelMutedClass}`}>
                        {account.holderName}
                      </span>
                    </span>
                  </Link>
                </td>
                <td className={tdClass}>
                  <span
                    className={`block text-body ${account.sales30d > 0 ? panelStrongClass : panelMutedClass}`}
                  >
                    {salesLabel(account)}
                  </span>
                  <span className={`block text-caption ${panelMutedClass}`}>{lastSale(account)}</span>
                </td>
                <td className={tdClass}>
                  <span
                    className={`block text-body tabular-nums ${account.plan ? panelStrongClass : panelMutedClass}`}
                  >
                    {planLabel(account)}
                  </span>
                  {day ? (
                    <span className={`block whitespace-nowrap text-caption ${panelMutedClass}`}>{day}</span>
                  ) : null}
                </td>
                <td className={`${tdClass} text-body ${panelStrongClass}`}>
                  <StatusDot tone={state.tone}>{state.label}</StatusDot>
                </td>
                <td className="py-2 align-middle">
                  <div className="flex items-center justify-end">
                    {enter(account)}
                    <Link
                      href={`/admin/cuentas/${account.id}`}
                      aria-label={`Ver ${account.tradeName}`}
                      className="inline-flex h-11 w-7 items-center justify-end text-zinc-400"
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
    </>
  );
}
