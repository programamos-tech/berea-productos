import Link from "next/link";
import { ChevronRight, RefreshCw, Store, User } from "lucide-react";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import {
  CustomersSearchBar,
  type CustomerActivityFilter,
  type CustomerKindFilter,
} from "@/components/admin/CustomersSearchBar";
import { IconTile } from "@/components/admin/IconTile";
import { AdminModuleHeader } from "@/components/admin/AdminModuleHeader";
import { CustomerKindLabel } from "@/components/admin/CustomerKindLabel";
import { CustomerRowActions } from "@/components/admin/CustomerRowActions";
import { AdminPagination } from "@/components/admin/AdminPagination";
import {
  StaticCopCents,
  StaticInteger,
} from "@/components/admin/ReportsAnimatedFigures";
import { fetchAdminCustomersPage } from "@/lib/supabase/admin-customers-list";
import { loadAdminPermissions } from "@/lib/load-admin-permissions";
import { formatStoreDateTime } from "@/lib/store-datetime-format";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const CUSTOMERS_PAGE_SIZE = 20;

const mutedClass = "text-zinc-500 dark:text-zinc-400";
const strongClass = "text-zinc-900 dark:text-zinc-100";
const thClass = `whitespace-nowrap pb-3 pr-5 text-sm font-normal ${mutedClass}`;
const tdClass = "py-3 pr-5 align-middle";
const linkClass =
  "text-[var(--admin-coral-hover)] underline-offset-2 hover:underline dark:text-[#b79cf6]";
const secondaryBtnClass =
  "inline-flex h-11 items-center justify-center rounded-lg border border-zinc-300 bg-white text-[15px] font-medium text-zinc-900 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-transparent dark:text-zinc-100 dark:hover:bg-zinc-800";

function searchParamFirst(
  v: string | string[] | undefined,
): string | undefined {
  if (typeof v === "string") return v;
  if (Array.isArray(v) && typeof v[0] === "string") return v[0];
  return undefined;
}

/** Misma lógica que el detalle: 1 punto por cada $10.000 gastados. */
function customerPoints(totalSpentCents: number, purchases: number) {
  return purchases > 0 ? Math.round(totalSpentCents / 10000) : 0;
}

function avgTicketCents(totalSpentCents: number, purchases: number) {
  return purchases > 0 ? Math.round(totalSpentCents / purchases) : null;
}

function lastPurchaseLabel(iso: string | null) {
  if (!iso) return "—";
  return formatStoreDateTime(iso, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Sin el año, para que quepa en un renglón del celular. El año está en la ficha. */
function shortDate(label: string): string {
  return label.replace(` de ${new Date().getFullYear()}`, "").replace(/ de /g, " ");
}

function CustomerTile({ wholesale }: { wholesale: boolean }) {
  return <IconTile icon={wholesale ? Store : User} tone={wholesale ? "deep" : "soft"} />;
}

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string | string[];
    kind?: string | string[];
    activity?: string | string[];
    page?: string | string[];
  }>;
}) {
  const sp = await searchParams;
  const q = searchParamFirst(sp.q)?.trim() ?? "";
  const kindRaw = searchParamFirst(sp.kind)?.trim() ?? "";
  const kind: CustomerKindFilter =
    kindRaw === "wholesale" || kindRaw === "retail" ? kindRaw : "all";
  const activityRaw = searchParamFirst(sp.activity)?.trim() ?? "";
  const activity: CustomerActivityFilter =
    activityRaw === "active" ||
    activityRaw === "inactive" ||
    activityRaw === "never"
      ? activityRaw
      : "all";
  const pageRaw = Number.parseInt(searchParamFirst(sp.page) ?? "1", 10);
  const pageRequested =
    Number.isFinite(pageRaw) && pageRaw > 0 ? Math.floor(pageRaw) : 1;

  const authPerm = await loadAdminPermissions();
  const canCreateCustomer = Boolean(authPerm?.permissions.clientes_crear);

  const supabase = await createSupabaseServerClient();
  const page = pageRequested;
  const {
    rows,
    total: totalFiltered,
    error,
    withoutShippingFields,
  } = await fetchAdminCustomersPage(supabase, {
    q,
    kind,
    activity,
    page,
    pageSize: CUSTOMERS_PAGE_SIZE,
  });

  const totalPages = Math.max(
    1,
    Math.ceil(totalFiltered / CUSTOMERS_PAGE_SIZE),
  );
  if (page > totalPages && totalFiltered > 0) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (kind !== "all") params.set("kind", kind);
    if (activity !== "all") params.set("activity", activity);
    if (totalPages > 1) params.set("page", String(totalPages));
    const qs = params.toString();
    redirect(qs ? `/admin/customers?${qs}` : "/admin/customers");
  }

  const buildPageHref = (p: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (kind !== "all") params.set("kind", kind);
    if (activity !== "all") params.set("activity", activity);
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return qs ? `/admin/customers?${qs}` : "/admin/customers";
  };

  const missingCustomersTable =
    error?.message?.toLowerCase().includes("customers") &&
    (error.message.includes("does not exist") ||
      error.message.includes("schema cache"));

  const hasFilters = Boolean(q) || kind !== "all" || activity !== "all";

  return (
    <div className="w-full min-w-0 pb-8">
      <AdminModuleHeader
        compactOnPhone
        title="Clientes"
        branchName={authPerm?.branchContext?.active.name}
        subtitle="Contactos, tipo de cliente y actividad de compra"
        actions={
          <>
            <Link
              href="/admin/customers"
              className={`${secondaryBtnClass} w-11`}
              title="Recargar listado"
              aria-label="Actualizar"
            >
              <RefreshCw
                className="size-[18px] shrink-0"
                strokeWidth={1.65}
                aria-hidden
              />
            </Link>
            {canCreateCustomer ? (
              <Link
                href="/admin/customers/new"
                className={`${secondaryBtnClass} px-4 max-sm:hidden`}
              >
                Nuevo cliente
              </Link>
            ) : null}
          </>
        }
      />

      {error || withoutShippingFields ? (
        <p role="alert" className={`mt-4 text-[15px] ${strongClass}`}>
          {!error
            ? "Faltan campos de envío en pedidos. Puedes aplicar la migración de shipping."
            : missingCustomersTable
              ? "Falta la tabla customers. Ejecuta la migración correspondiente en Supabase."
              : "No se pudo cargar la lista de clientes. Revisa la conexión y permisos."}
        </p>
      ) : null}

      <div className="mt-5">
        <Suspense fallback={<div className="h-11" />}>
          <CustomersSearchBar
            initialQ={q}
            initialKind={kind}
            initialActivity={activity}
          />
        </Suspense>
      </div>

      {error ? null : totalFiltered === 0 ? (
        <div className="py-16 text-center text-[15px]">
          <p className={mutedClass}>
            {hasFilters
              ? "Ningún cliente coincide con estos filtros."
              : "Todavía no hay clientes."}
          </p>
          {hasFilters ? (
            <Link
              href="/admin/customers"
              className={`mt-3 inline-block ${linkClass}`}
            >
              Limpiar filtros
            </Link>
          ) : canCreateCustomer ? (
            <Link
              href="/admin/customers/new"
              className={`mt-3 inline-block ${linkClass}`}
            >
              Crear cliente
            </Link>
          ) : null}
        </div>
      ) : (
        <section className="mt-6" aria-label="Listado de clientes">
          {/* Celular: toda la fila abre la ficha, donde están las acciones. */}
          <ul role="list" className="md:hidden">
            {rows.map((r) => {
              const ticket = avgTicketCents(r.totalSpent, r.purchases);
              return (
                <li
                  key={r.id}
                  className="border-t border-zinc-200 first:border-t-0 dark:border-zinc-800"
                >
                  <Link
                    href={`/admin/customers/${r.id}`}
                    prefetch={false}
                    className="flex items-center gap-3 py-3.5"
                  >
                    <CustomerTile wholesale={r.customerKind === "wholesale"} />
                    <span className="min-w-0 flex-1">
                      <span className={`block text-[15px] font-medium ${strongClass}`}>
                        {r.name}
                      </span>
                      <span className={`mt-0.5 block text-sm ${mutedClass}`}>
                        <CustomerKindLabel
                          wholesale={r.customerKind === "wholesale"}
                          discountPercent={r.wholesaleDiscountPercent}
                        />
                        {r.documentId?.trim() ? ` · ${r.documentId.trim()}` : ""}
                      </span>
                      <span className={`mt-0.5 block text-sm ${mutedClass}`}>
                        {r.purchases > 0
                          ? `${r.purchases} ${r.purchases === 1 ? "compra" : "compras"} · ${shortDate(lastPurchaseLabel(r.lastPurchaseAt))}`
                          : "Sin compras"}
                      </span>
                    </span>
                    {ticket != null ? (
                      <span className="shrink-0 text-right">
                        <span className={`block text-[15px] font-medium ${strongClass}`}>
                          <StaticCopCents cents={ticket} />
                        </span>
                        <span className={`mt-0.5 block text-sm ${mutedClass}`}>
                          ticket promedio
                        </span>
                        <span className={`mt-0.5 block text-sm ${mutedClass}`}>
                          <StaticInteger
                            value={customerPoints(r.totalSpent, r.purchases)}
                          />{" "}
                          puntos
                        </span>
                      </span>
                    ) : null}
                    <ChevronRight
                      className={`size-4 shrink-0 ${mutedClass}`}
                      strokeWidth={1.75}
                      aria-hidden
                    />
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[720px] text-[15px]">
              <thead>
                <tr>
                  <th className={`${thClass} text-left`}>Cliente</th>
                  <th className={`${thClass} text-left`}>Documento</th>
                  <th className={`${thClass} text-left`}>Tipo</th>
                  <th className={`${thClass} text-right`}>Compras</th>
                  <th className={`${thClass} text-right`}>Ticket promedio</th>
                  <th className={`${thClass} text-left`}>Última compra</th>
                  <th className={`${thClass} text-right`}>Puntos</th>
                  <th className={`${thClass} !pr-0 pl-[9px] text-left`}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const ticket = avgTicketCents(r.totalSpent, r.purchases);
                  return (
                    <tr
                      key={r.id}
                      className="border-t border-zinc-200 dark:border-zinc-800"
                    >
                      <td className={tdClass}>
                        <span className="flex items-center gap-3.5">
                        <span className="hidden xl:block">
                          <CustomerTile wholesale={r.customerKind === "wholesale"} />
                        </span>
                        <Link
                          href={`/admin/customers/${r.id}`}
                          prefetch={false}
                          className={`underline-offset-2 hover:underline ${strongClass}`}
                        >
                          {r.name}
                        </Link>
                        </span>
                      </td>
                      <td className={`${tdClass} whitespace-nowrap ${mutedClass}`}>
                        {r.documentId?.trim() || "—"}
                      </td>
                      <td className={`${tdClass} whitespace-nowrap ${mutedClass}`}>
                        <CustomerKindLabel
                          wholesale={r.customerKind === "wholesale"}
                          discountPercent={r.wholesaleDiscountPercent}
                        />
                      </td>
                      <td className={`${tdClass} text-right ${mutedClass}`}>
                        <StaticInteger value={r.purchases} />
                      </td>
                      <td
                        className={`${tdClass} whitespace-nowrap text-right font-medium ${strongClass}`}
                      >
                        {ticket != null ? <StaticCopCents cents={ticket} /> : "—"}
                      </td>
                      <td className={`${tdClass} whitespace-nowrap ${mutedClass}`}>
                        {lastPurchaseLabel(r.lastPurchaseAt)}
                      </td>
                      <td className={`${tdClass} text-right ${strongClass}`}>
                        <StaticInteger
                          value={customerPoints(r.totalSpent, r.purchases)}
                        />
                      </td>
                      <td className="py-1.5">
                        <CustomerRowActions
                          customerId={r.id}
                          lastOrderId={r.lastOrderId}
                          email={r.email ?? ""}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <AdminPagination
            page={page}
            pageSize={CUSTOMERS_PAGE_SIZE}
            total={totalFiltered}
            buildHref={buildPageHref}
          />
        </section>
      )}
    </div>
  );
}
