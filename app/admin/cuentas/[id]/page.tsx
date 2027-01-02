import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { notFound } from "next/navigation";
import { AdminBackLink } from "@/components/admin/AdminBackLink";
import { SuspendAccountButton } from "@/components/admin/OperatorAccountControls";
import { OperatorAccountEnterButton } from "@/components/admin/OperatorAccountEnterButton";
import { OperatorAccountLogo } from "@/components/admin/OperatorAccountLogo";
import { ACCOUNT_STATUS } from "@/components/admin/PlatformAccountsTable";
import { StatusDot } from "@/components/admin/StatusDot";
import { listedAccountModules } from "@/lib/admin-account-modules";
import { todayYmdInReportStore } from "@/lib/admin-report-range";
import { dayAndAge } from "@/lib/day-age";
import { formatCop } from "@/lib/money";
import {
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

  const [tenantRes, accounts, charges, tickets, productsRes, customersRes] = await Promise.all([
    service
      .from("tenants")
      .select("brand, custom_domains, created_at")
      .eq("id", id)
      .eq("kind", "customer")
      .maybeSingle(),
    fetchPlatformAccounts(service),
    fetchPlatformCharges(service, today, { tenantId: id }),
    fetchSupportTickets(service, { tenantId: id }),
    service.from("products").select("id", { count: "exact", head: true }).eq("tenant_id", id),
    service.from("customers").select("id", { count: "exact", head: true }).eq("tenant_id", id),
  ]);
  const tenant = tenantRes.data;
  const account = accounts.find((item) => item.id === id);
  if (!tenant || !account) notFound();

  const brand = parseTenantBrand(tenant.brand);
  const domains = ((tenant.custom_domains ?? []) as string[]).filter(Boolean);
  const { tone, label } = ACCOUNT_STATUS[account.status];
  const overdue = charges.filter((charge) => charge.status === "overdue");
  const openTickets = tickets.filter((ticket) => ticket.status !== "done").length;
  const modules = listedAccountModules();
  const modulesOn = modules.filter((mod) => !account.disabledModules.includes(mod.id)).length;
  const q = encodeURIComponent(account.tradeName);

  const sections: [string, string, string][] = [
    [
      "Pagos",
      overdue.length > 0
        ? `Debe ${formatCop(overdue.reduce((sum, charge) => sum + charge.amountCents, 0))}`
        : account.plan
          ? `${charges.some((charge) => charge.status === "review") ? "Por confirmar" : charges.some((charge) => charge.status === "pending") ? "Por cobrar" : "Al día"} · ${formatCop(account.plan.amountCents)} al mes`
          : "Sin mensualidad",
      `/admin/cuentas/pagos/${id}`,
    ],
    [
      "Soportes",
      openTickets === 0 ? "Ninguno abierto" : openTickets === 1 ? "1 abierto" : `${openTickets} abiertos`,
      `/admin/cuentas/soportes?estado=all&q=${q}`,
    ],
    [
      "Usuarios",
      `${account.activeUsers} con acceso`,
      `/admin/cuentas/usuarios?q=${q}`,
    ],
    [
      "Módulos",
      `${modulesOn} de ${modules.length} encendidos`,
      `/admin/cuentas/modulos?q=${q}`,
    ],
  ];
  const use: [string, string][] = [
    ["Ventas en 30 días", account.sales30d.toLocaleString("es-CO")],
    ["Facturó en 30 días", formatCop(account.salesTotal30d)],
    ["Última venta", dayAndAge(account.lastSaleAt, today)?.ago ?? "Nunca"],
    ["Último ingreso", dayAndAge(account.lastSignInAt, today)?.ago ?? "Nunca"],
    ["Productos", (productsRes.count ?? 0).toLocaleString("es-CO")],
    ["Clientes", (customersRes.count ?? 0).toLocaleString("es-CO")],
  ];
  const details: [string, string | null | undefined][] = [
    ["Titular", account.holderName],
    ["Correo", account.email],
    ["WhatsApp", brand.whatsapp || brand.phone],
    ["Razón social", brand.legal_name],
    ["NIT", brand.tax_nit],
    ["Ciudad", brand.city],
    ["Dirección", brand.address],
    ["Página", domains[0] ?? tenantProductHost(account.slug)],
    ["Cliente desde", dayAndAge(tenant.created_at as string, today)?.day],
  ];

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
              <StatusDot tone={tone}>{label}</StatusDot>
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link href={`/admin/cuentas/${id}/editar`} className={`${panelSecondaryBtnClass} px-4`}>
            Editar datos
          </Link>
          {account.canEnter ? (
            <OperatorAccountEnterButton row={account} className={`${panelPrimaryBtnClass} h-11`}>
              Entrar
            </OperatorAccountEnterButton>
          ) : null}
        </div>
      </header>

      <dl className={`grid grid-cols-2 gap-x-6 gap-y-5 py-7 md:grid-cols-3 ${panelRowClass}`}>
        {use.map(([name, value]) => (
          <div key={name} className="min-w-0">
            <dt className={`text-body ${panelMutedClass}`}>{name}</dt>
            <dd className={`text-heading font-medium tabular-nums ${panelStrongClass}`}>{value}</dd>
          </div>
        ))}
      </dl>

      <div className={`grid gap-x-14 gap-y-9 pt-7 lg:grid-cols-2 ${panelRowClass}`}>
        <section className="min-w-0">
          <h2 className={`mb-2 text-heading font-medium ${panelStrongClass}`}>Datos</h2>
          <dl>
            {details
              .filter(([, value]) => value)
              .map(([name, value]) => (
                <div key={name} className={`flex gap-4 py-2.5 first:border-t-0 ${panelRowClass}`}>
                  <dt className={`w-32 shrink-0 text-body ${panelMutedClass}`}>{name}</dt>
                  <dd className={`min-w-0 break-words text-body ${panelStrongClass}`}>{value}</dd>
                </div>
              ))}
          </dl>
        </section>
        <section className="min-w-0">
          <h2 className={`mb-2 text-heading font-medium ${panelStrongClass}`}>Cómo va</h2>
          <ul role="list">
            {sections.map(([name, value, href]) => (
              <li key={name} className={`first:border-t-0 ${panelRowClass}`}>
                <Link
                  href={href}
                  className="flex min-h-12 items-center gap-4 transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-900/60"
                >
                  <span className={`w-24 shrink-0 text-body ${panelMutedClass}`}>{name}</span>
                  <span className={`min-w-0 flex-1 text-body ${panelStrongClass}`}>{value}</span>
                  <ChevronRight className="size-4 shrink-0 text-zinc-400" strokeWidth={1.75} aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
          <div className={`pt-3 ${panelRowClass}`}>
            <SuspendAccountButton
              tenantId={id}
              tradeName={account.tradeName}
              suspended={account.status === "suspended"}
            />
          </div>
        </section>
      </div>
    </div>
  );
}
