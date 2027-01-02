import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { AdminBackLink } from "@/components/admin/AdminBackLink";
import {
  AccountModuleSwitches,
  AccountTeamSwitches,
  SuspendAccountButton,
} from "@/components/admin/OperatorAccountControls";
import { OperatorAccountEnterButton } from "@/components/admin/OperatorAccountEnterButton";
import { OperatorAccountLogo } from "@/components/admin/OperatorAccountLogo";
import { PlatformChargeList } from "@/components/admin/PlatformChargeList";
import { PlatformPlanButton } from "@/components/admin/PlatformPlanButton";
import { StatusDot } from "@/components/admin/StatusDot";
import { NewSupportButton, SupportTicketList } from "@/components/admin/SupportTickets";
import {
  isAccountModuleEnabled,
  listedAccountModules,
  parseDisabledAccountModules,
} from "@/lib/admin-account-modules";
import {
  collaboratorJobRoleLabel,
  normalizeCollaboratorJobRole,
} from "@/lib/admin-permissions";
import { todayYmdInReportStore } from "@/lib/admin-report-range";
import { dayAndAge } from "@/lib/day-age";
import { formatCop } from "@/lib/money";
import {
  panelLinkClass,
  panelMutedClass,
  panelPrimaryBtnClass,
  panelRowClass,
  panelSecondaryBtnClass,
  panelStrongClass,
} from "@/lib/panel-styles";
import {
  ensurePlatformCharges,
  fetchPlatformAccounts,
  fetchPlatformCharges,
  fetchSupportTickets,
} from "@/lib/platform-data";
import { isActingTenantId } from "@/lib/platform-operator";
import { requirePlatformOperator } from "@/lib/platform-operator-actions";
import { tenantProductHost } from "@/lib/tenancy";
import { parseTenantBrand } from "@/lib/tenant-brand";

export const dynamic = "force-dynamic";

/** Cobros y soportes que se ven aquí; el resto está en su listado. */
const VISIBLE = 6;

function Section({
  title,
  hint,
  action,
  children,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={`pb-9 pt-7 first:border-t-0 first:pt-0 ${panelRowClass}`}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className={`text-heading font-medium ${panelStrongClass}`}>{title}</h2>
          {hint ? <p className={`mt-0.5 text-caption ${panelMutedClass}`}>{hint}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export default async function AdminCuentaDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { service } = await requirePlatformOperator();
  if (!isActingTenantId(id)) notFound();
  const today = todayYmdInReportStore();
  await ensurePlatformCharges(service, today);

  const [tenantRes, accounts, charges, tickets, staffRes, eventsRes, productsRes, customersRes] =
    await Promise.all([
      service
        .from("tenants")
        .select("slug, brand, custom_domains, created_at, disabled_modules")
        .eq("id", id)
        .eq("kind", "customer")
        .maybeSingle(),
      fetchPlatformAccounts(service),
      fetchPlatformCharges(service, today, { tenantId: id }),
      fetchSupportTickets(service, { tenantId: id }),
      service
        .from("profiles")
        .select("id, display_name, login_username, public_email, job_role, is_active")
        .eq("tenant_id", id)
        .eq("is_platform_operator", false)
        .order("display_name", { ascending: true }),
      service
        .from("platform_events")
        .select("id, summary, created_at, profiles(display_name)")
        .eq("tenant_id", id)
        .order("created_at", { ascending: false })
        .limit(8),
      service.from("products").select("id", { count: "exact", head: true }).eq("tenant_id", id),
      service.from("customers").select("id", { count: "exact", head: true }).eq("tenant_id", id),
    ]);
  const tenant = tenantRes.data;
  const account = accounts.find((item) => item.id === id);
  if (!tenant || !account) notFound();

  const suspended = account.status === "suspended";
  const brand = parseTenantBrand(tenant.brand);
  const disabledModules = parseDisabledAccountModules(tenant.disabled_modules);
  const domains = ((tenant.custom_domains ?? []) as string[]).filter(Boolean);
  const supportAccounts = [{ id, name: account.tradeName }];
  const owed = charges.filter((c) => c.status === "overdue" || c.status === "pending");
  const sortedCharges = [
    ...owed.sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    ...charges.filter((c) => c.status === "paid" || c.status === "voided"),
  ];
  const shownCharges = sortedCharges.slice(0, Math.max(VISIBLE, owed.length));
  const openTickets = tickets.filter((ticket) => ticket.status !== "done");
  const shownTickets = [...openTickets, ...tickets.filter((t) => t.status === "done")].slice(
    0,
    Math.max(VISIBLE, openTickets.length),
  );
  const events = (eventsRes.data ?? []) as unknown as {
    id: string;
    summary: string;
    created_at: string;
    profiles: { display_name: string | null } | null;
  }[];
  const use: [string, string][] = [
    ["Ventas en 30 días", account.sales30d.toLocaleString("es-CO")],
    ["Facturó en 30 días", formatCop(account.salesTotal30d)],
    ["Última venta", dayAndAge(account.lastSaleAt, today)?.ago ?? "Nunca"],
    ["Último ingreso", dayAndAge(account.lastSignInAt, today)?.ago ?? "Nunca"],
    ["Productos", (productsRes.count ?? 0).toLocaleString("es-CO")],
    ["Clientes", (customersRes.count ?? 0).toLocaleString("es-CO")],
  ];
  const details = (
    [
      ["Titular", account.holderName],
      ["Correo", account.email],
      ["WhatsApp", brand.whatsapp || brand.phone],
      ["Razón social", brand.legal_name],
      ["NIT", brand.tax_nit],
      ["Ciudad", brand.city],
      ["Dirección", brand.address],
      ["Dirección web", domains[0] ?? tenantProductHost(account.slug)],
      ["Cliente desde", dayAndAge(tenant.created_at as string, today)?.day],
    ] as [string, string | null | undefined][]
  ).filter(([, value]) => value);

  return (
    <div className="w-full min-w-0">
      <AdminBackLink href="/admin/cuentas">Cuentas</AdminBackLink>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-4">
        <div className="flex min-w-0 items-center gap-4">
          <OperatorAccountLogo
            src={account.logoSrc}
            name={account.tradeName}
            size={56}
            plateColor={account.plateColor}
            fullColor={account.logoFullColor}
          />
          <div className="min-w-0">
            <h1 className={`break-words text-title font-medium ${panelStrongClass}`}>
              {account.tradeName}
            </h1>
            <p className={`mt-0.5 text-body ${panelStrongClass}`}>
              <StatusDot tone={suspended ? "red" : account.status === "trial" ? "amber" : "green"}>
                {suspended ? "Suspendida" : account.status === "trial" ? "En prueba" : "Activa"}
              </StatusDot>
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link href={`/admin/cuentas/${id}/editar`} className={`${panelSecondaryBtnClass} px-4`}>
            Editar datos
          </Link>
          {account.canEnter ? (
            <OperatorAccountEnterButton
              row={account}
              className={`${panelPrimaryBtnClass} h-11`}
            >
              Entrar
            </OperatorAccountEnterButton>
          ) : null}
        </div>
      </header>

      <div
        className={`grid pt-7 lg:grid-cols-[minmax(0,1fr)_17rem] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-10 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-14 ${panelRowClass}`}
      >
        <div className="order-2 min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <Section title="Pagos">
            {shownCharges.length === 0 ? (
              <p className={`py-3 text-body ${panelMutedClass}`}>
                {account.plan
                  ? "El primer cobro aparece 5 días antes de su fecha."
                  : "Configura la mensualidad para empezar a cobrar."}
              </p>
            ) : (
              <PlatformChargeList charges={shownCharges} contacts={[account.contact]} today={today} />
            )}
            {charges.length > shownCharges.length ? (
              <Link
                href={`/admin/cuentas/pagos?estado=all&q=${encodeURIComponent(account.tradeName)}`}
                className={`inline-flex min-h-11 items-center text-body ${panelLinkClass}`}
              >
                Ver todos los pagos
              </Link>
            ) : null}
          </Section>

          <Section
            title="Soportes"
            action={<NewSupportButton accounts={supportAccounts} secondary />}
          >
            {shownTickets.length === 0 ? (
              <p className={`py-3 text-body ${panelMutedClass}`}>No han pedido soporte.</p>
            ) : (
              <SupportTicketList tickets={shownTickets} accounts={supportAccounts} today={today} />
            )}
            {tickets.length > shownTickets.length ? (
              <Link
                href={`/admin/cuentas/soportes?estado=all&q=${encodeURIComponent(account.tradeName)}`}
                className={`inline-flex min-h-11 items-center text-body ${panelLinkClass}`}
              >
                Ver todos los soportes
              </Link>
            ) : null}
          </Section>

          <Section title="Equipo" hint="Si apagas a alguien, deja de poder entrar al panel.">
            {(staffRes.data ?? []).length === 0 ? (
              <p className={`py-3 text-body ${panelMutedClass}`}>Todavía no hay usuarios.</p>
            ) : (
              <AccountTeamSwitches
                tenantId={id}
                people={(staffRes.data ?? []).map((person) => ({
                  id: String(person.id),
                  name: person.display_name?.trim() || person.login_username || "Sin nombre",
                  detail: [
                    collaboratorJobRoleLabel(normalizeCollaboratorJobRole(person.job_role)),
                    person.public_email?.trim() || person.login_username?.trim(),
                  ]
                    .filter(Boolean)
                    .join(" · "),
                  active: person.is_active !== false,
                }))}
              />
            )}
          </Section>

          <Section
            title="Módulos"
            hint="Los apagados se siguen viendo en su menú, con la opción de adquirirlos."
          >
            <AccountModuleSwitches
              tenantId={id}
              modules={listedAccountModules().map((mod) => ({
                id: mod.id,
                label: mod.label,
                enabled: isAccountModuleEnabled(disabledModules, mod.id),
              }))}
            />
          </Section>

          {events.length > 0 ? (
            <Section title="Historial" hint="Cambios hechos desde la administración de Berea.">
              <ul>
                {events.map((event) => (
                  <li key={event.id} className={`py-3 ${panelRowClass}`}>
                    <p className={`break-words text-body ${panelStrongClass}`}>{event.summary}</p>
                    <p className={`text-caption ${panelMutedClass}`}>
                      {event.profiles?.display_name?.trim() || "Berea"} ·{" "}
                      {dayAndAge(event.created_at, today)?.ago}
                    </p>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}
        </div>

        <aside className="order-1 min-w-0 pb-8 lg:col-start-2 lg:row-start-1 lg:pb-6">
          <p className={`text-body ${panelMutedClass}`}>Mensualidad</p>
          <p className={`mt-1 text-title font-medium tabular-nums ${panelStrongClass}`}>
            {account.plan ? formatCop(account.plan.amountCents) : "Sin configurar"}
          </p>
          {account.plan ? (
            <p className={`mt-1 text-body ${panelMutedClass}`}>
              {account.plan.paused
                ? "Cobros en pausa"
                : account.plan.billingDay === 31
                  ? "Paga a fin de mes"
                  : `Paga el ${account.plan.billingDay} de cada mes`}
              {account.plan.autoReminders ? "" : " · sin avisos automáticos"}
            </p>
          ) : null}
          <div className="mt-4">
            <PlatformPlanButton
              tenantId={id}
              tradeName={account.tradeName}
              plan={account.plan}
              currentMonth={today.slice(0, 7)}
            />
          </div>

        </aside>

        <aside className="order-3 min-w-0 lg:col-start-2 lg:row-start-2">
          <dl className={`space-y-2 pt-5 text-body ${panelRowClass}`}>
            {use.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4">
                <dt className={panelMutedClass}>{label}</dt>
                <dd className={`text-right tabular-nums ${panelStrongClass}`}>{value}</dd>
              </div>
            ))}
          </dl>

          <dl className={`mt-5 space-y-3 pt-5 ${panelRowClass}`}>
            {details.map(([label, value]) => (
              <div key={label}>
                <dt className={`text-caption ${panelMutedClass}`}>{label}</dt>
                <dd className={`break-words text-body ${panelStrongClass}`}>{value}</dd>
              </div>
            ))}
          </dl>

          <div className={`mt-5 pt-4 ${panelRowClass}`}>
            <SuspendAccountButton
              tenantId={id}
              tradeName={account.tradeName}
              suspended={suspended}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
