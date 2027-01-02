import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { AdminModuleHeader } from "@/components/admin/AdminModuleHeader";
import {
  PlatformAccountsTable,
  type AccountPayment,
} from "@/components/admin/PlatformAccountsTable";
import { StatusDot, type StatusDotTone } from "@/components/admin/StatusDot";
import { prettyReportDayLabel, todayYmdInReportStore } from "@/lib/admin-report-range";
import { dayAndAge } from "@/lib/day-age";
import { formatCop } from "@/lib/money";
import {
  panelMutedClass,
  panelPrimaryBtnClass,
  panelRowClass,
  panelStrongClass,
} from "@/lib/panel-styles";
import { dueLabel } from "@/lib/platform-billing";
import {
  ensurePlatformCharges,
  fetchPlatformAccounts,
  fetchPlatformCharges,
  fetchSupportTickets,
} from "@/lib/platform-data";
import { requirePlatformOperator } from "@/lib/platform-operator-actions";

export const dynamic = "force-dynamic";

/** Días sin vender para avisar que una cuenta que sí vendía se quedó quieta. */
const QUIET_DAYS = 7;

type Attention = {
  key: string;
  href: string;
  title: string;
  detail: string;
  tone: StatusDotTone;
  label: string;
};

export default async function AdminCuentasPage() {
  const { service } = await requirePlatformOperator();
  const today = todayYmdInReportStore();
  await ensurePlatformCharges(service, today);
  const [accounts, charges, tickets] = await Promise.all([
    fetchPlatformAccounts(service),
    fetchPlatformCharges(service, today),
    fetchSupportTickets(service),
  ]);

  const nameById = new Map(accounts.map((account) => [account.id, account.tradeName]));
  const overdue = charges
    .filter((charge) => charge.status === "overdue")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const pending = charges.filter((charge) => charge.status === "pending");
  const month = today.slice(0, 7);
  const openTickets = tickets.filter((ticket) => ticket.status !== "done");
  const sum = (items: { amountCents: number }[]) =>
    items.reduce((total, item) => total + item.amountCents, 0);

  const payments = new Map<string, AccountPayment>();
  for (const charge of [...overdue, ...pending]) {
    const current = payments.get(charge.tenantId) ?? { overdueCents: 0, pendingCents: 0 };
    if (charge.status === "overdue") current.overdueCents += charge.amountCents;
    else current.pendingCents += charge.amountCents;
    payments.set(charge.tenantId, current);
  }

  const attention: Attention[] = [
    ...openTickets
      .filter((ticket) => ticket.priority === "high")
      .map((ticket) => ({
        key: ticket.id,
        href: "/admin/cuentas/soportes",
        title: ticket.title,
        detail: `${nameById.get(ticket.tenantId) ?? ""} · ${dayAndAge(ticket.createdAt, today)?.ago ?? ""}`,
        tone: "red" as const,
        label: "Soporte urgente",
      })),
    ...overdue.map((charge) => ({
      key: charge.id,
      href: `/admin/cuentas/${charge.tenantId}`,
      title: nameById.get(charge.tenantId) ?? "",
      detail: `${formatCop(charge.amountCents)} · ${dueLabel(charge.dueDate, today)}`,
      tone: "red" as const,
      label: "Pago vencido",
    })),
    ...accounts.flatMap((account) => {
      const last = dayAndAge(account.lastSaleAt, today);
      if (account.sandbox || account.status === "suspended" || !last || last.days < QUIET_DAYS) return [];
      return [
        {
          key: `quieta-${account.id}`,
          href: `/admin/cuentas/${account.id}`,
          title: account.tradeName,
          detail: `Última venta: ${last.ago.toLowerCase()}`,
          tone: "amber" as const,
          label: "Dejó de vender",
        },
      ];
    }),
  ];

  const figures: [string, string, string?][] = [
    [
      "Vencido",
      formatCop(sum(overdue)),
      overdue.length === 1 ? "1 cobro" : `${overdue.length} cobros`,
    ],
    [
      "Por cobrar",
      formatCop(sum(pending)),
      pending.length === 1 ? "1 cobro" : `${pending.length} cobros`,
    ],
    [
      "Recaudado este mes",
      formatCop(
        sum(charges.filter((charge) => charge.status === "paid" && charge.paidOn?.startsWith(month))),
      ),
    ],
    ["Soportes abiertos", String(openTickets.length)],
  ];

  return (
    <div className="flex w-full min-w-0 flex-col gap-8">
      <AdminModuleHeader
        icon="cuentas"
        title="Cuentas"
        subtitle={prettyReportDayLabel(today)}
        actions={
          <Link href="/empezar" className={`${panelPrimaryBtnClass} h-11`}>
            Nueva cuenta
          </Link>
        }
      />

      <dl className="grid grid-cols-2 gap-x-6 gap-y-6 lg:grid-cols-4">
        {figures.map(([label, value, hint]) => (
          <div key={label} className="min-w-0">
            <dt className={`text-body ${panelMutedClass}`}>{label}</dt>
            <dd className={`mt-0.5 text-title font-medium tabular-nums ${panelStrongClass}`}>
              {value}
            </dd>
            {hint ? <dd className={`text-caption ${panelMutedClass}`}>{hint}</dd> : null}
          </div>
        ))}
      </dl>

      {attention.length > 0 ? (
        <section className={`pt-7 ${panelRowClass}`}>
          <h2 className={`text-heading font-medium ${panelStrongClass}`}>Para revisar</h2>
          <ul role="list" className="mt-2">
            {attention.map((item) => (
              <li key={item.key} className={`first:border-t-0 ${panelRowClass}`}>
                <Link
                  href={item.href}
                  className="flex items-center gap-5 py-3 transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-900/60"
                >
                  <span className="min-w-0 flex-1">
                    <span className={`block break-words text-body font-medium ${panelStrongClass}`}>
                      {item.title}
                    </span>
                    <span className={`block text-caption ${panelMutedClass}`}>{item.detail}</span>
                  </span>
                  <span className={`shrink-0 text-body ${panelStrongClass}`}>
                    <StatusDot tone={item.tone}>{item.label}</StatusDot>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-zinc-400" strokeWidth={1.75} aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className={`pt-7 ${panelRowClass}`}>
        <h2 className={`mb-3 text-heading font-medium ${panelStrongClass}`}>
          Todas las cuentas
        </h2>
        <PlatformAccountsTable accounts={accounts} payments={payments} today={today} />
      </section>
    </div>
  );
}
