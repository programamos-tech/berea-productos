import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminBackLink } from "@/components/admin/AdminBackLink";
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
} from "@/lib/panel-styles";
import {
  chargeMethodLabel,
  dueLabel,
  monthTitle,
  type ChargeStatus,
  type PlatformCharge,
} from "@/lib/platform-billing";
import {
  ensurePlatformCharges,
  fetchPlatformAccounts,
  fetchPlatformCharges,
} from "@/lib/platform-data";
import { isActingTenantId } from "@/lib/platform-operator";
import { requirePlatformOperator } from "@/lib/platform-operator-actions";
import {
  platformActionsClass,
  platformCellClass,
  platformRowClass,
  platformTableClass,
  platformTheadClass,
} from "@/lib/platform-table";

export const dynamic = "force-dynamic";

const STATUS: Record<ChargeStatus, { tone: StatusDotTone; label: string }> = {
  review: { tone: "amber", label: "Por confirmar" },
  overdue: { tone: "red", label: "Vencido" },
  pending: { tone: "amber", label: "Por cobrar" },
  paid: { tone: "green", label: "Pagado" },
  voided: { tone: "gray", label: "Anulado" },
};

function detail(charge: PlatformCharge, today: string): string {
  if (charge.status === "voided") return charge.voidReason ?? "";
  if (charge.status === "paid") {
    return [
      charge.paidOn ? prettyReportDayLabel(charge.paidOn) : null,
      chargeMethodLabel(charge.method),
      charge.note,
    ]
      .filter(Boolean)
      .join(" · ");
  }
  if (charge.status === "review") {
    const sent = dayAndAge(charge.receipt?.createdAt ?? null, today);
    return `Subió el comprobante${sent ? ` ${sent.ago.toLowerCase()}` : ""}`;
  }
  const reminded = dayAndAge(charge.lastReminder?.at ?? null, today);
  return [
    dueLabel(charge.dueDate, today),
    charge.receipt?.status === "rejected"
      ? `comprobante rechazado: ${charge.receipt.rejectReason}`
      : null,
    reminded
      ? `avisado por ${charge.lastReminder?.channel === "email" ? "correo" : "WhatsApp"} ${reminded.ago.toLowerCase()}`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

export default async function AdminPagosCuentaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { service } = await requirePlatformOperator();
  if (!isActingTenantId(id)) notFound();
  const today = todayYmdInReportStore();
  await ensurePlatformCharges(service, today);
  const [accounts, charges] = await Promise.all([
    fetchPlatformAccounts(service),
    fetchPlatformCharges(service, today, { tenantId: id }),
  ]);
  const account = accounts.find((item) => item.id === id);
  if (!account) notFound();
  const { plan } = account;

  return (
    <div className="w-full min-w-0">
      <AdminBackLink href="/admin/cuentas/pagos">Pagos</AdminBackLink>
      <header className="mb-7 flex flex-wrap items-center justify-between gap-x-4 gap-y-4">
        <div className="min-w-0">
          <h1 className={`break-words text-title font-medium ${panelStrongClass}`}>
            Pagos de {account.tradeName}
          </h1>
          <p className={`mt-1 text-body ${panelMutedClass}`}>
            {plan
              ? `${formatCop(plan.amountCents)} al mes · ${
                  plan.paused
                    ? "cobros en pausa"
                    : plan.billingDay === 31
                      ? "paga a fin de mes"
                      : `paga el ${plan.billingDay}`
                }${
                  plan.blockAfterDays === null
                    ? " · nunca entra en pausa"
                    : ` · entra en pausa ${plan.blockAfterDays === 1 ? "1 día" : `${plan.blockAfterDays} días`} después`
                }`
              : "Todavía no tiene mensualidad"}
            {" · "}
            <Link href={`/admin/cuentas/${id}`} className={panelLinkClass}>
              Ver la cuenta
            </Link>
          </p>
        </div>
        <PlatformPlanButton
          tenantId={id}
          tradeName={account.tradeName}
          plan={plan}
          currentMonth={today.slice(0, 7)}
          compact
        />
      </header>
      {charges.length === 0 ? (
        <p className={`py-16 text-center text-body ${panelMutedClass}`}>
          {plan
            ? "El primer cobro aparece 5 días antes de su fecha."
            : "Configura la mensualidad para empezar a cobrar."}
        </p>
      ) : (
        <table className={platformTableClass}>
          <thead className={platformTheadClass}>
            <tr>
              <th scope="col" className={`${panelThClass} w-[20%]`}>Mes</th>
              <th scope="col" className={panelThClass}>Valor</th>
              <th scope="col" className={panelThClass}>Estado</th>
              <th scope="col" className={`${panelThClass} w-[26%]`}>Detalle</th>
              <th scope="col" className={panelThClass}>
                <span className="sr-only">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody className="max-md:block">
            {charges.map((charge) => {
              const { tone, label } = STATUS[charge.status];
              return (
                <tr key={charge.id} className={platformRowClass}>
                  <td className={`${platformCellClass} text-body font-medium ${panelStrongClass}`}>
                    {monthTitle(charge.month)}
                  </td>
                  <td
                    className={`${platformCellClass} whitespace-nowrap text-body tabular-nums ${
                      charge.status === "voided" ? `line-through ${panelMutedClass}` : panelStrongClass
                    }`}
                  >
                    {formatCop(charge.amountCents)}
                  </td>
                  <td className={`${platformCellClass} text-body max-md:order-last max-md:self-start ${panelStrongClass}`}>
                    <StatusDot tone={tone}>{label}</StatusDot>
                  </td>
                  <td className={`${platformCellClass} text-caption ${panelMutedClass}`}>
                    {detail(charge, today)}
                  </td>
                  <td className={platformActionsClass}>
                    <PlatformChargeActions
                      charge={charge}
                      contact={account.contact}
                      today={today}
                      canVoid
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
