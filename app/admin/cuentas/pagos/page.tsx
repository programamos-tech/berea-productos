import Link from "next/link";
import { AdminModuleHeader } from "@/components/admin/AdminModuleHeader";
import { ListFiltersBar } from "@/components/admin/ListFiltersBar";
import { PlatformAccountCell } from "@/components/admin/PlatformAccountCell";
import { PlatformChargeActions } from "@/components/admin/PlatformChargeActions";
import { PlatformPlanButton } from "@/components/admin/PlatformPlanButton";
import { StatusDot, type StatusDotTone } from "@/components/admin/StatusDot";
import { prettyReportDayLabel, todayYmdInReportStore } from "@/lib/admin-report-range";
import { dayAndAge } from "@/lib/day-age";
import { formatCop } from "@/lib/money";
import {
  panelLinkClass,
  panelMutedClass,
  panelStrongClass,
  panelThClass,
  panelWarnTextClass,
} from "@/lib/panel-styles";
import { dueLabel, type PlatformCharge } from "@/lib/platform-billing";
import {
  ensurePlatformCharges,
  fetchPlatformAccounts,
  fetchPlatformCharges,
  type PlatformAccount,
} from "@/lib/platform-data";
import { requirePlatformOperator } from "@/lib/platform-operator-actions";
import { billingEmailReady } from "@/lib/platform-reminders";
import {
  platformActionsClass,
  platformCellClass,
  platformRowClass,
  platformTableClass,
  platformTheadClass,
  searchable,
} from "@/lib/platform-table";

export const dynamic = "force-dynamic";

const FILTERS = [
  { value: "all", label: "Todas" },
  { value: "review", label: "Por confirmar" },
  { value: "overdue", label: "Vencidas" },
  { value: "pending", label: "Por cobrar" },
  { value: "paid", label: "Al día" },
  { value: "none", label: "Sin mensualidad" },
] as const;
type AccountBilling = Exclude<(typeof FILTERS)[number]["value"], "all">;

const STATUS: Record<AccountBilling, { tone: StatusDotTone; label: string }> = {
  review: { tone: "amber", label: "Por confirmar" },
  overdue: { tone: "red", label: "Vencida" },
  pending: { tone: "amber", label: "Por cobrar" },
  paid: { tone: "green", label: "Al día" },
  none: { tone: "gray", label: "Sin mensualidad" },
};
const ORDER: AccountBilling[] = ["review", "overdue", "pending", "paid", "none"];

type Row = {
  account: PlatformAccount;
  billing: AccountBilling;
  /** Cobros sin pagar, del más viejo al más nuevo. */
  owed: PlatformCharge[];
  lastPaid: PlatformCharge | null;
};

function toRow(account: PlatformAccount, charges: PlatformCharge[]): Row {
  const owed = charges
    .filter((charge) => charge.status !== "paid" && charge.status !== "voided")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const lastPaid =
    charges
      .filter((charge) => charge.status === "paid")
      .sort((a, b) => b.month.localeCompare(a.month))[0] ?? null;
  const review = owed.find((charge) => charge.status === "review");
  // El comprobante por confirmar va primero, aunque haya otro mes sin pagar.
  if (review) owed.unshift(...owed.splice(owed.indexOf(review), 1));
  const billing = review
    ? "review"
    : owed[0]?.status === "overdue"
      ? "overdue"
      : owed.length > 0
        ? "pending"
        : account.plan
          ? "paid"
          : "none";
  return { account, billing, owed, lastPaid };
}

export default async function AdminPagosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; estado?: string }>;
}) {
  const sp = await searchParams;
  const { service } = await requirePlatformOperator();
  const today = todayYmdInReportStore();
  await ensurePlatformCharges(service, today);
  const [accounts, charges] = await Promise.all([
    fetchPlatformAccounts(service),
    fetchPlatformCharges(service, today),
  ]);

  const filter = FILTERS.some((option) => option.value === sp.estado) ? sp.estado! : "all";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const all = accounts
    .filter((account) => !account.sandbox)
    .map((account) =>
      toRow(
        account,
        charges.filter((charge) => charge.tenantId === account.id),
      ),
    );
  const rows = all
    .filter(
      (row) =>
        (filter === "all" || row.billing === filter) &&
        (!q ||
          searchable(`${row.account.tradeName} ${row.account.holderName}`).includes(searchable(q))),
    )
    .sort((a, b) => ORDER.indexOf(a.billing) - ORDER.indexOf(b.billing));

  const sum = (items: PlatformCharge[]) =>
    items.reduce((total, charge) => total + charge.amountCents, 0);
  const figures: [string, number][] = [
    ["Vencido", sum(charges.filter((charge) => charge.status === "overdue"))],
    ["Por cobrar", sum(charges.filter((charge) => charge.status === "pending" || charge.status === "review"))],
    [
      "Recaudado este mes",
      sum(
        charges.filter(
          (charge) => charge.status === "paid" && charge.paidOn?.startsWith(today.slice(0, 7)),
        ),
      ),
    ],
  ];

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <AdminModuleHeader title="Pagos" subtitle="Qué cuentas están al día y cuáles deben" />
      <dl className="mb-3 grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-3">
        {figures.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className={`text-body ${panelMutedClass}`}>{label}</dt>
            <dd className={`mt-0.5 text-title font-medium tabular-nums ${panelStrongClass}`}>
              {formatCop(value)}
            </dd>
          </div>
        ))}
      </dl>
      <ListFiltersBar
        initialQ={q}
        estado={filter}
        options={[...FILTERS]}
        placeholder="Negocio o titular"
      />
      {billingEmailReady() ? null : (
        <p className={`mt-1 text-body ${panelWarnTextClass}`}>
          Los avisos automáticos por correo todavía no están activos. Recordar por
          WhatsApp sí funciona.
        </p>
      )}
      <section className="mt-3">
        {rows.length === 0 ? (
          <p className={`py-16 text-center text-body ${panelMutedClass}`}>
            {q ? `No hay cuentas que coincidan con «${q}».` : "No hay cuentas en este estado."}
          </p>
        ) : (
          <table className={platformTableClass}>
            <thead className={platformTheadClass}>
              <tr>
                <th scope="col" className={`${panelThClass} w-[27%]`}>Cuenta</th>
                <th scope="col" className={panelThClass}>Mensualidad</th>
                <th scope="col" className={panelThClass}>Estado</th>
                <th scope="col" className={panelThClass}>Último pago</th>
                <th scope="col" className={panelThClass}>
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody className="max-md:block">
              {rows.map(({ account, billing, owed, lastPaid }) => {
                const href = `/admin/cuentas/pagos/${account.id}`;
                const next = owed[0];
                const reminded = dayAndAge(next?.lastReminder?.at ?? null, today);
                const { tone, label } = STATUS[billing];
                return (
                  <tr key={account.id} className={platformRowClass}>
                    <td className={platformCellClass}>
                      <PlatformAccountCell account={account} href={href} />
                    </td>
                    <td className={`${platformCellClass} max-md:text-right`}>
                      <span
                        className={`block text-body tabular-nums ${account.plan ? panelStrongClass : panelMutedClass}`}
                      >
                        {account.plan ? formatCop(account.plan.amountCents) : "—"}
                      </span>
                      {account.plan ? (
                        <span className={`block whitespace-nowrap text-caption ${panelMutedClass}`}>
                          {account.plan.paused
                            ? "En pausa"
                            : account.plan.billingDay === 31
                              ? "Fin de mes"
                              : `El ${account.plan.billingDay}`}
                        </span>
                      ) : null}
                    </td>
                    <td className={`${platformCellClass} max-md:col-span-2`}>
                      <span className={`block text-body ${panelStrongClass}`}>
                        <StatusDot tone={tone}>
                          {owed.length > 1 && billing !== "review" ? `Debe ${owed.length} meses` : label}
                        </StatusDot>
                      </span>
                      {next ? (
                        <span className={`block text-caption ${panelMutedClass}`}>
                          {next.status === "review"
                            ? "Subió el comprobante"
                            : dueLabel(next.dueDate, today)}
                          {next.status !== "review" && reminded ? ` · avisado ${reminded.ago.toLowerCase()}` : ""}
                        </span>
                      ) : null}
                    </td>
                    <td
                      className={`${platformCellClass} whitespace-nowrap text-body max-md:hidden ${panelMutedClass}`}
                    >
                      {lastPaid?.paidOn ? prettyReportDayLabel(lastPaid.paidOn) : "—"}
                    </td>
                    <td className={platformActionsClass}>
                      {next ? (
                        <PlatformChargeActions charge={next} contact={account.contact} today={today} />
                      ) : account.plan ? (
                        <Link
                          href={href}
                          className={`flex min-h-11 items-center text-body md:justify-end ${panelLinkClass}`}
                        >
                          Ver pagos
                        </Link>
                      ) : (
                        <PlatformPlanButton
                          tenantId={account.id}
                          tradeName={account.tradeName}
                          plan={null}
                          currentMonth={today.slice(0, 7)}
                          compact
                        />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
