import { accountAllowsCredit } from "@/lib/admin-account-modules";
import { loadAdminPermissions } from "@/lib/load-admin-permissions";
import type { ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminModuleHeader } from "@/components/admin/AdminModuleHeader";
import { WhatsAppIcon } from "@/components/brand/WhatsAppIcon";
import { CustomerKindLabel } from "@/components/admin/CustomerKindLabel";
import { CustomerDetailHeaderActions } from "@/components/admin/CustomerDetailHeaderActions";
import { fetchAdminCustomerDetail } from "@/lib/supabase/admin-customer-detail";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatCop } from "@/lib/money";
import { fetchCustomerCreditDebtCents } from "@/lib/admin-order-credits";
import { formatStoreDateTime } from "@/lib/store-datetime-format";
import {
  averageTicketByDay,
  averageTicketByMonth,
  ticketTrendMonthOverMonthPercent,
} from "@/lib/customer-ticket-trend";
import { CustomerTicketTrendChart } from "@/components/admin/CustomerTicketTrendChart";
import {
  ventaFormaPagoBadge,
  ventaNumeroReferencia,
} from "@/lib/ventas-sales";
import { addCalendarDaysReport, todayYmdInReportStore } from "@/lib/admin-report-range";
import { requestStorefrontOrigin } from "@/lib/request-storefront-origin";
import {
  storefrontUrlForBranch,
  storefrontUrlLabel,
} from "@/lib/storefront-branch-url";

export const dynamic = "force-dynamic";

const mutedClass = "text-zinc-500 dark:text-zinc-400";

const sectionTitleClass =
  "text-[17px] font-medium text-zinc-900 dark:text-zinc-100";

const figureClass =
  "mt-1 text-2xl font-medium tracking-tight text-zinc-900 dark:text-zinc-100";

const linkClass =
  "text-[var(--admin-coral-hover)] underline-offset-2 hover:underline dark:text-[#b79cf6]";

const thClass = `pb-3 pr-4 text-left text-sm font-normal ${mutedClass}`;

const rowClass =
  "border-t border-zinc-200 dark:border-zinc-800";

const DOT = {
  green: "bg-[#2a9a7c]",
  amber: "bg-[#d9920a]",
  red: "bg-[#c4565c]",
  gray: "bg-[#a8a4b3]",
} as const;

const orderStatusDot: Record<string, string> = {
  pending: DOT.amber,
  paid: DOT.green,
  failed: DOT.red,
  cancelled: DOT.red,
};

function StatusDot({ color, children }: { color: string; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span className={`size-[7px] shrink-0 rounded-full ${color}`} aria-hidden />
      {children}
    </span>
  );
}

function Figure({
  label,
  value,
  note,
}: {
  label: string;
  value: ReactNode;
  note?: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <p className={`text-[15px] ${mutedClass}`}>{label}</p>
      <p className={figureClass}>{value}</p>
      {note ? <p className={`mt-1 text-sm ${mutedClass}`}>{note}</p> : null}
    </div>
  );
}

function DataRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={`flex gap-4 py-3 text-[15px] first:border-t-0 ${rowClass}`}>
      <dt className={`w-28 shrink-0 ${mutedClass}`}>{label}</dt>
      <dd className="min-w-0 flex-1 break-words text-zinc-900 dark:text-zinc-100">
        {children}
      </dd>
    </div>
  );
}

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
};

function whatsappHref(phone: string): string | null {
  const d = phone.replace(/\D/g, "");
  if (d.length < 8) return null;
  const withCc = d.startsWith("57") ? d : `57${d}`;
  return `https://wa.me/${withCc}`;
}

export default async function AdminCustomerDetailPage({
  params,
  searchParams,
}: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const perm = await loadAdminPermissions();

  const supabase = await createSupabaseServerClient();
  const [{ detail, error }, creditDebtCents] = await Promise.all([
    fetchAdminCustomerDetail(supabase, id),
    fetchCustomerCreditDebtCents(supabase, id),
  ]);

  if (error) {
    return (
      <p className="text-sm text-amber-700 dark:text-amber-300">
        No se pudo cargar el cliente. Revisa migraciones y permisos.
      </p>
    );
  }

  if (!detail) notFound();

  const {
    customer,
    addresses,
    stats,
    customerOrders,
    matchedOrdersByEmailFallback,
  } = detail;

  const orderStatusLabel: Record<string, string> = {
    pending: "Pendiente",
    paid: "Pagado",
    failed: "Fallido",
    cancelled: "Cancelado",
  };

  const isWholesale = customer.customer_kind === "wholesale";
  let wholesaleStorePath: string | null = null;
  if (isWholesale && customer.branch_id) {
    const { data: branch } = await supabase
      .from("branches")
      .select("code,is_default")
      .eq("id", customer.branch_id)
      .maybeSingle();
    if (branch?.code) {
      wholesaleStorePath = storefrontUrlForBranch(await requestStorefrontOrigin(perm?.tenantId), {
        code: String(branch.code),
        isDefault: branch.is_default === true,
      });
    }
  }
  const ventas = stats.purchases;
  const totalCents = stats.totalSpent;
  const ticketCents = ventas > 0 ? Math.round(totalCents / ventas) : null;
  const ticketTrendMonthly = averageTicketByMonth(stats.days);
  const trendPct = ticketTrendMonthOverMonthPercent(ticketTrendMonthly);
  // Últimos 150 días; si no compró en ese lapso, toda la historia.
  const trendFrom = addCalendarDaysReport(todayYmdInReportStore(), -150);
  const recentDays = stats.days.filter((d) => d.dayKey >= trendFrom);
  const ticketTrendPoints = averageTicketByDay(
    recentDays.length > 0 ? recentDays : stats.days,
  );
  const domiCount = stats.deliveryCount;
  const tiendaCount = Math.max(0, ventas - domiCount);
  const puntosRef = ventas > 0 ? Math.round(totalCents / 10000) : 0;

  const lastPaidAt = stats.lastPurchaseAt;
  const lastPurchaseLabel =
    typeof lastPaidAt === "string"
      ? formatStoreDateTime(lastPaidAt, {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : "—";

  const msSincePurchase =
    typeof lastPaidAt === "string"
      // Server-rendered relative value; refreshed with the dynamic page request.
      // eslint-disable-next-line react-hooks/purity
      ? Date.now() - new Date(lastPaidAt).getTime()
      : null;
  const daysSincePurchase =
    msSincePurchase != null
      ? Math.max(0, Math.floor(msSincePurchase / (24 * 60 * 60 * 1000)))
      : null;
  const daysSincePurchaseMain =
    daysSincePurchase == null
      ? "—"
      : daysSincePurchase === 0
        ? "Hoy"
        : String(daysSincePurchase);
  const daysSincePurchaseUnit =
    daysSincePurchase == null || daysSincePurchase === 0
      ? null
      : daysSincePurchase === 1
        ? "día"
        : "días";
  const activoReciente =
    ventas > 0 &&
    msSincePurchase != null &&
    msSincePurchase < 90 * 24 * 60 * 60 * 1000;

  const addressBlocks =
    addresses.length > 0
      ? addresses
      : customer.shipping_address?.trim()
        ? [
            {
              id: "primary-shipping",
              label: "Principal",
              address_line: customer.shipping_address.trim(),
              reference: "",
              sort_order: 0,
            },
          ]
        : [];

  const cityPostal = [customer.shipping_city, customer.shipping_postal_code]
    .filter((x) => String(x ?? "").trim())
    .join(
      customer.shipping_city && customer.shipping_postal_code ? " · " : "",
    );

  const addressLine =
    [
      addressBlocks[0]
        ? [addressBlocks[0].address_line, addressBlocks[0].reference]
            .filter(Boolean)
            .join(" · ")
        : null,
      cityPostal || null,
    ]
      .filter(Boolean)
      .join(" · ") || null;

  const phoneDigits = customer.phone?.replace(/\D/g, "") ?? "";
  const wa =
    customer.phone?.trim() && customer.phone !== "—"
      ? whatsappHref(customer.phone)
      : null;

  const actividadLabel =
    ventas <= 0 ? "Sin compras" : activoReciente ? "Activo" : "Inactivo";
  const actividadDot = actividadLabel === "Activo" ? DOT.green : DOT.gray;

  const birthLabel =
    customer.birth_date != null && String(customer.birth_date).trim() !== ""
      ? new Date(`${String(customer.birth_date).trim()}T12:00:00`).toLocaleDateString(
          "es-CO",
          { day: "numeric", month: "short" },
        )
      : null;

  const recentOrders = customerOrders;
  const topRows = stats.topProducts.slice(0, 6);

  const phone =
    customer.phone?.trim() && customer.phone !== "—"
      ? customer.phone.trim()
      : null;
  const email = customer.email?.trim() || null;

  return (
    <div className="pb-8">
      {sp.error === "delete" ? (
        <p className="mb-4 text-[15px] text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)]">
          No se pudo eliminar el cliente. Intenta de nuevo.
        </p>
      ) : null}

      <Link
        href="/admin/customers"
        className={`-ml-1 mb-2 inline-flex min-h-9 items-center gap-1 text-[15px] transition-colors hover:text-zinc-900 dark:hover:text-zinc-100 ${mutedClass}`}
      >
        <ChevronLeft className="size-4" strokeWidth={1.75} aria-hidden />
        Clientes
      </Link>

      <AdminModuleHeader
        title={customer.name}
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-x-5 gap-y-1">
            <StatusDot color={actividadDot}>{actividadLabel}</StatusDot>
            <CustomerKindLabel
              wholesale={isWholesale}
              discountPercent={customer.wholesale_discount_percent}
            />
            <span>
              {puntosRef.toLocaleString("es-CO")}{" "}
              {puntosRef === 1 ? "punto" : "puntos"}
            </span>
            {matchedOrdersByEmailFallback ? (
              <StatusDot color={DOT.amber}>Pedidos encontrados por correo</StatusDot>
            ) : null}
          </span>
        }
        actions={
          <CustomerDetailHeaderActions
            customerId={id}
            customerName={customer.name}
          />
        }
      />

      <section
        aria-label="Resumen de compras"
        className="mt-6 flex flex-col gap-x-12 gap-y-6 border-b border-zinc-200 pb-8 lg:flex-row lg:items-start dark:border-zinc-800"
      >
        <div className="min-w-0 shrink-0">
          <p className={`text-[15px] ${mutedClass}`}>Total comprado</p>
          <p className="mt-1 text-[40px] font-medium leading-none tracking-[-0.02em] text-zinc-900 sm:text-[56px] dark:text-zinc-100">
            {formatCop(totalCents)}
          </p>
        </div>
        <div className="grid min-w-0 flex-1 grid-cols-2 items-start gap-x-6 gap-y-6 sm:grid-cols-4">
          <Figure
            label="Compras"
            value={ventas}
            note={
              ventas === 0
                ? null
                : domiCount === 0
                  ? "En tienda"
                  : tiendaCount === 0
                    ? "A domicilio"
                    : `${tiendaCount} en tienda, ${domiCount} a domicilio`
            }
          />
          <Figure
            label="Ticket promedio"
            value={ticketCents != null ? formatCop(ticketCents) : "—"}
            note={
              trendPct != null
                ? `${trendPct >= 0 ? "+" : ""}${trendPct.toLocaleString("es-CO")}% frente al mes anterior con compras`
                : null
            }
          />
          <Figure
            label="Última compra"
            value={
              daysSincePurchaseUnit
                ? `${daysSincePurchaseMain} ${daysSincePurchaseUnit}`
                : daysSincePurchaseMain
            }
            note={lastPurchaseLabel !== "—" ? lastPurchaseLabel : null}
          />
          <Figure
            label="Deuda a crédito"
            value={creditDebtCents > 0 ? formatCop(creditDebtCents) : "Sin deuda"}
            note={
              creditDebtCents > 0 && accountAllowsCredit(perm?.permissions ?? {}) ? (
                <Link
                  href={`/admin/creditos?cliente=${encodeURIComponent(id)}`}
                  className={linkClass}
                >
                  Ver créditos
                </Link>
              ) : null
            }
          />
        </div>
      </section>

      <div className="mt-8 grid grid-cols-1 gap-x-14 gap-y-10 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-10 lg:order-2 lg:col-span-5">
          <section>
            <h2 className={sectionTitleClass}>Datos</h2>
            <dl className="mt-2">
              <DataRow label={customer.document_type === "nit" ? "NIT" : "Cédula"}>
                {customer.document_id?.trim() || "—"}
              </DataRow>
              <DataRow label="Teléfono">
                {phone ? (
                  <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <a href={`tel:${phoneDigits}`} className="hover:underline">
                      {phone}
                    </a>
                    {wa ? (
                      <a
                        href={wa}
                        target="_blank"
                        rel="noreferrer"
                        className={`inline-flex items-center gap-1.5 ${linkClass}`}
                      >
                        <WhatsAppIcon className="size-4 shrink-0" />
                        WhatsApp
                      </a>
                    ) : null}
                  </span>
                ) : (
                  "—"
                )}
              </DataRow>
              <DataRow label="Correo">
                {email ? (
                  <a href={`mailto:${email}`} className="hover:underline">
                    {email.split("@")[0]}
                    <wbr />
                    {email.includes("@") ? email.slice(email.indexOf("@")) : null}
                  </a>
                ) : (
                  "—"
                )}
              </DataRow>
              <DataRow label="Dirección">{addressLine || "—"}</DataRow>
              {birthLabel ? (
                <DataRow label="Cumpleaños">{birthLabel}</DataRow>
              ) : null}
              <DataRow label="Factura electrónica">
                {customer.requires_electronic_invoice ? "Sí" : "No"}
              </DataRow>
              <DataRow label="Cliente desde">
                {formatStoreDateTime(customer.created_at, {
                  month: "long",
                  year: "numeric",
                })}
              </DataRow>
              {isWholesale && customer.storefront_access_code ? (
                <DataRow label="Código de la tienda">
                  <span className="font-medium tracking-[0.12em]">
                    {customer.storefront_access_code}
                  </span>
                  {wholesaleStorePath ? (
                    <a
                      href={wholesaleStorePath}
                      target="_blank"
                      rel="noreferrer"
                      className={`mt-1 block break-all ${linkClass}`}
                    >
                      {storefrontUrlLabel(wholesaleStorePath)}
                    </a>
                  ) : null}
                </DataRow>
              ) : null}
            </dl>
          </section>

          <section>
            <h2 className={sectionTitleClass}>Productos más comprados</h2>
            {topRows.length === 0 ? (
              <p className={`mt-3 text-[15px] ${mutedClass}`}>
                Todavía no tiene compras pagadas.
              </p>
            ) : (
              <table className="mt-4 w-full text-[15px]">
                <thead>
                  <tr>
                    <th className={thClass}>Producto</th>
                    <th className={`${thClass} !text-right`}>Unidades</th>
                    <th className={`${thClass} !pr-0 !text-right`}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {topRows.map((row, i) => (
                    <tr key={`${row.name}-${i}`} className={rowClass}>
                      <td className="py-3 pr-4 text-zinc-900 dark:text-zinc-100">
                        {row.name}
                      </td>
                      <td className={`py-3 pr-4 text-right ${mutedClass}`}>
                        {row.quantity}
                      </td>
                      <td className="whitespace-nowrap py-3 text-right font-medium text-zinc-900 dark:text-zinc-100">
                        {formatCop(row.totalCents)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-10 lg:order-1 lg:col-span-7">
          {ticketTrendPoints.length > 1 ? (
            <section>
              <h2 className={sectionTitleClass}>Ticket por día</h2>
              <div className="mt-5">
                <CustomerTicketTrendChart points={ticketTrendPoints} />
              </div>
            </section>
          ) : null}

          <section>
            <h2 className={sectionTitleClass}>Pedidos</h2>
            {recentOrders.length === 0 ? (
              <p className={`mt-3 text-[15px] ${mutedClass}`}>
                Todavía no tiene pedidos.
              </p>
            ) : (
              <table className="mt-4 w-full text-[15px]">
                <thead>
                  <tr>
                    <th className={thClass}>Factura</th>
                    <th className={`${thClass} hidden sm:table-cell`}>Pago</th>
                    <th className={thClass}>Estado</th>
                    <th className={`${thClass} hidden sm:table-cell`}>Fecha</th>
                    <th className={`${thClass} !pr-0 !text-right`}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((o) => {
                    const created =
                      typeof o.created_at === "string"
                        ? formatStoreDateTime(o.created_at, {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })
                        : "—";
                    const pago = ventaFormaPagoBadge(o.wompi_reference, {
                      checkoutPaymentMethod: o.checkout_payment_method,
                    });
                    const voided =
                      o.status === "cancelled" || o.status === "failed";
                    return (
                      <tr key={o.id} className={rowClass}>
                        <td className="py-3.5 pr-4">
                          <Link
                            href={`/admin/orders/${o.id}`}
                            prefetch={false}
                            className={linkClass}
                          >
                            {ventaNumeroReferencia(o.id)}
                          </Link>
                          <span className={`mt-0.5 block text-sm sm:hidden ${mutedClass}`}>
                            {created}, {pago.label}
                          </span>
                        </td>
                        <td className={`hidden py-3.5 pr-4 sm:table-cell ${mutedClass}`}>
                          {pago.label}
                        </td>
                        <td className="py-3.5 pr-4 text-zinc-900 dark:text-zinc-100">
                          <StatusDot color={orderStatusDot[o.status] ?? DOT.gray}>
                            {orderStatusLabel[o.status] ?? o.status}
                          </StatusDot>
                        </td>
                        <td
                          className={`hidden whitespace-nowrap py-3.5 pr-4 sm:table-cell ${mutedClass}`}
                        >
                          {created}
                        </td>
                        <td
                          className={`whitespace-nowrap py-3.5 text-right ${
                            voided
                              ? `line-through ${mutedClass}`
                              : "font-medium text-zinc-900 dark:text-zinc-100"
                          }`}
                        >
                          {formatCop(Number(o.total_cents ?? 0))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
