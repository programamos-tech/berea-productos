import Link from "next/link";
import { ChevronRight, Lock, LockOpen } from "lucide-react";
import { Suspense } from "react";
import { unstable_noStore as noStore } from "next/cache";
import { CashRegisterFiltersBar } from "@/components/admin/CashRegisterFiltersBar";
import { CashRegisterPageChrome } from "@/components/admin/CashRegisterPageChrome";
import { CashDifference } from "@/components/admin/CashRegisterForms";
import { ClickableTableRow } from "@/components/admin/ClickableTableRow";
import { IconTile } from "@/components/admin/IconTile";
import { AdminPagination } from "@/components/admin/AdminPagination";
import { StaticCopCents } from "@/components/admin/ReportsAnimatedFigures";
import { StatusDot } from "@/components/admin/StatusDot";
import {
  prettyReportDayLabel,
  prettyReportWeekdayLabel,
  todayYmdInReportStore,
} from "@/lib/admin-report-range";
import {
  closedSessionToBlindSummary,
  fetchCashDayLiveTotals,
  fetchCashSessionForBusinessDay,
  fetchCashSessionsPage,
  fetchOpenCashSession,
  fetchSuggestedOpeningFloatCents,
  toBlindCashSummary,
  type CashSessionStatus,
} from "@/lib/cash-register";
import {
  panelMutedClass,
  panelRowClass,
  panelStrongClass,
  panelThClass,
} from "@/lib/panel-styles";
import { requireAdminAnyPermission } from "@/lib/require-admin-permission";
import { formatStoreDateTime } from "@/lib/store-datetime-format";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 15;

function errorMessage(code: string | undefined): string | null {
  switch (code) {
    case "float":
      return "El efectivo del día anterior no es válido.";
    case "counted":
      return "El efectivo contado no es válido.";
    case "already_open":
      return "Ya hay una caja abierta.";
    case "day_closed":
      return "Este día ya tiene un cierre. La próxima caja se puede abrir mañana a partir de las 12:00 a. m. (hora Colombia).";
    case "not_open":
      return "La sesión ya no está abierta.";
    case "session":
      return "No se encontró la sesión de caja.";
    case "token":
      return "No se pudo validar el envío. Recarga e intenta de nuevo.";
    case "db":
      return "No se pudo guardar el cierre. Intenta de nuevo.";
    case "notes_required":
      return "La nota del cierre es obligatoria. Escribe un resumen o comentario e intenta de nuevo.";
    case "need_open":
      return "Primero abre la caja del día para poder facturar y usar el panel.";
    default:
      return null;
  }
}

/** Candado cerrado para los cierres y abierto para la caja de hoy. */
function CashDayTile({ open }: { open: boolean }) {
  return <IconTile icon={open ? LockOpen : Lock} tone={open ? "deep" : "soft"} />;
}

function MoneyCell({ cents }: { cents: number | null | undefined }) {
  return (
    <td className={`whitespace-nowrap py-3 pr-4 text-right ${panelStrongClass}`}>
      {cents != null ? <StaticCopCents cents={cents} /> : "—"}
    </td>
  );
}

function parseStatusFilter(
  raw: string | string[] | undefined,
): "all" | CashSessionStatus {
  const v = typeof raw === "string" ? raw : "";
  if (v === "open" || v === "closed") return v;
  return "all";
}

function parseDayParam(raw: string | string[] | undefined): string {
  const v = typeof raw === "string" ? raw.trim() : "";
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "";
}

export default async function AdminCajaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  noStore();
  const perm = await requireAdminAnyPermission(["caja_ver", "caja_gestionar"]);
  const canManage = Boolean(perm.permissions.caja_gestionar);
  const sp = await searchParams;
  const errRaw = typeof sp.error === "string" ? sp.error : undefined;
  const banner = errorMessage(errRaw);
  const pageRaw = typeof sp.page === "string" ? Number(sp.page) : 1;
  const requestedPage =
    Number.isFinite(pageRaw) && pageRaw >= 1 ? Math.floor(pageRaw) : 1;

  const filterQ = typeof sp.q === "string" ? sp.q.trim() : "";
  const filterStatus = parseStatusFilter(sp.status);
  const filterFrom = parseDayParam(sp.from);
  const filterTo = parseDayParam(sp.to);
  const hasListFilters = Boolean(
    filterQ || filterStatus !== "all" || filterFrom || filterTo,
  );

  const listOpts = {
    pageSize: PAGE_SIZE,
    q: filterQ || undefined,
    status: filterStatus,
    from: filterFrom || undefined,
    to: filterTo || undefined,
  };

  const supabase = await createSupabaseServerClient();
  const today = todayYmdInReportStore();
  const [open, todaySession, firstPage, suggestedOpeningFloatCents] =
    await Promise.all([
      fetchOpenCashSession(supabase),
      fetchCashSessionForBusinessDay(supabase, today),
      fetchCashSessionsPage(supabase, { ...listOpts, page: requestedPage }),
      fetchSuggestedOpeningFloatCents(supabase),
    ]);

  const sessionsTotal = firstPage.total;
  const totalPages = Math.max(1, Math.ceil(sessionsTotal / PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);
  const sessionsPage =
    page === requestedPage
      ? firstPage
      : await fetchCashSessionsPage(supabase, { ...listOpts, page });
  const { rows: recent } = sessionsPage;

  const closedByIds = [
    ...new Set(
      recent
        .map((s) => s.closed_by)
        .filter((id): id is string => Boolean(id)),
    ),
  ];
  const profileIds = [
    ...new Set([
      ...(open?.opened_by ? [open.opened_by] : []),
      ...closedByIds,
    ]),
  ];
  const { data: profileRows } =
    profileIds.length > 0
      ? await supabase
          .from("profiles")
          .select("id,display_name,login_username")
          .in("id", profileIds)
      : {
          data: [] as {
            id: string;
            display_name: string | null;
            login_username: string | null;
          }[],
        };

  const profileLabel = new Map<string, string>();
  for (const p of profileRows ?? []) {
    const display = String(p.display_name ?? "").trim();
    const login = String(p.login_username ?? "").trim();
    const label = display || login;
    if (label) profileLabel.set(String(p.id), label);
  }

  const live = open
    ? await fetchCashDayLiveTotals(
        supabase,
        open.business_day,
        open.opening_float_cents,
      )
    : null;
  const blind = live
    ? toBlindCashSummary(live, open!.opening_float_cents)
    : null;

  const openedByLabel = open?.opened_by
    ? (profileLabel.get(open.opened_by) ?? null)
    : null;

  const openedAtLabel = open?.opened_at
    ? formatStoreDateTime(open.opened_at, {
        dateStyle: "short",
        timeStyle: "short",
      })
    : null;

  const dayLabel = prettyReportDayLabel(open?.business_day ?? today);
  const todayLabel = prettyReportDayLabel(today);
  const todayAlreadyClosed = !open && todaySession?.status === "closed";
  const canOpenToday = canManage && !open && !todayAlreadyClosed;
  const previewClose =
    typeof sp.preview === "string" &&
    sp.preview === "cierre" &&
    todayAlreadyClosed &&
    Boolean(todaySession);

  const previewBlind =
    previewClose && todaySession
      ? closedSessionToBlindSummary(todaySession)
      : null;

  const modalMode =
    previewClose
      ? ("close" as const)
      : open && canManage && blind
        ? ("close" as const)
        : canOpenToday
          ? ("open" as const)
          : null;

  function buildPageHref(p: number): string {
    const params = new URLSearchParams();
    if (filterQ) params.set("q", filterQ);
    if (filterStatus !== "all") params.set("status", filterStatus);
    if (filterFrom) params.set("from", filterFrom);
    if (filterTo) params.set("to", filterTo);
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return qs ? `/admin/caja?${qs}` : "/admin/caja";
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-3 pb-8">
      <CashRegisterPageChrome
        canManage={canManage}
        todayAlreadyClosed={todayAlreadyClosed}
        hasOpenSession={Boolean(open)}
        todaySessionId={todaySession?.id ?? null}
        todayLabel={todayLabel}
        branchName={perm.branchContext.active.name}
        modalMode={modalMode}
        businessDayLabel={dayLabel}
        sessionId={previewClose ? todaySession?.id : open?.id}
        openedAtLabel={openedAtLabel}
        openedByLabel={openedByLabel}
        blind={previewBlind ?? blind}
        errorBanner={banner}
        suggestedOpeningFloatCents={suggestedOpeningFloatCents}
        autoOpenModal={Boolean(modalMode)}
        previewClose={Boolean(previewClose)}
      />

      {!open && !canManage && !todayAlreadyClosed ? (
        <p className={`text-body ${panelMutedClass}`}>
          No hay caja abierta. Pídele a alguien con permiso de gestionar caja que
          la abra.
        </p>
      ) : null}

      {open ? (
        <p
          className={`flex flex-wrap gap-x-4 gap-y-1 text-body ${panelMutedClass}`}
        >
          <span className={panelStrongClass}>
            <StatusDot tone="amber">Caja abierta, {dayLabel}</StatusDot>
          </span>
          {!canManage && blind ? (
            <span>
              {blind.salesCount} facturas, {blind.unitsSold} unidades,{" "}
              {blind.expenseLines.length} egresos. El resumen completo queda al
              cerrar.
            </span>
          ) : null}
        </p>
      ) : null}

      <Suspense fallback={<div className="h-11" />}>
        <CashRegisterFiltersBar
          initialQ={filterQ}
          initialStatus={filterStatus}
          initialFrom={filterFrom}
          initialTo={filterTo}
          today={today}
        />
      </Suspense>

      {recent.length === 0 ? (
        <p className={`py-16 text-center text-body ${panelMutedClass}`}>
          {hasListFilters
            ? "No hay cierres con esos filtros."
            : "Todavía no hay cierres."}
        </p>
      ) : (
        <section className="mt-3" aria-label="Cierres de caja">
          <ul role="list" className="md:hidden">
            {recent.map((s) => {
              const day = prettyReportDayLabel(s.business_day);
              const tile = <CashDayTile open={s.status === "open"} />;
              const body = (
                <>
                  {tile}
                  <span className="min-w-0 flex-1">
                    <span className={`block text-body font-medium ${panelStrongClass}`}>
                      {day}
                    </span>
                    <span className={`mt-0.5 block truncate text-caption ${panelMutedClass}`}>
                      {prettyReportWeekdayLabel(s.business_day, today).split(",")[0]} ·{" "}
                      {s.status === "open"
                        ? "Abierta"
                        : ((s.closed_by && profileLabel.get(s.closed_by)) ??
                          "Cerrada")}
                    </span>
                    {s.notes?.trim() ? (
                      <span
                        className={`mt-0.5 block truncate text-caption ${panelMutedClass}`}
                      >
                        {s.notes.trim()}
                      </span>
                    ) : null}
                  </span>
                  <span className="shrink-0 text-right">
                    {s.counted_cash_cents != null ? (
                      <>
                        <span className={`block text-body font-medium ${panelStrongClass}`}>
                          <StaticCopCents cents={s.counted_cash_cents} />
                        </span>
                        <span className={`mt-0.5 block text-caption ${panelMutedClass}`}>
                          contado
                        </span>
                      </>
                    ) : null}
                    {s.cash_difference_cents != null ? (
                      <span className={`mt-0.5 block text-body ${panelStrongClass}`}>
                        <CashDifference diff={s.cash_difference_cents} />
                      </span>
                    ) : null}
                  </span>
                </>
              );
              return (
                <li key={s.id} className={`${panelRowClass} first:border-t-0`}>
                  {s.status === "closed" ? (
                    <Link
                      href={`/admin/caja/${s.id}`}
                      prefetch={false}
                      className="flex items-center gap-3 py-3.5"
                    >
                      {body}
                      <ChevronRight
                        className={`size-4 shrink-0 ${panelMutedClass}`}
                        strokeWidth={1.75}
                        aria-hidden
                      />
                    </Link>
                  ) : (
                    <div className="flex items-center gap-3 py-3.5 pr-7">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="hidden min-w-0 overflow-x-auto md:block">
            <table className="w-full min-w-[840px] text-left text-body">
              <thead>
                <tr>
                  <th className={panelThClass}>Día</th>
                  <th className={panelThClass}>Cerró</th>
                  <th className={`${panelThClass} text-right`}>Transferencia</th>
                  <th className={`${panelThClass} text-right`}>Datáfono</th>
                  <th className={`${panelThClass} text-right`}>Esperado</th>
                  <th className={`${panelThClass} text-right`}>Contado</th>
                  <th className={panelThClass}>Diferencia</th>
                  <th className={`${panelThClass} !pr-0 text-right`}>Unidades</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((s) => {
                  const note = String(s.notes ?? "").trim();
                  const day = prettyReportDayLabel(s.business_day);
                  const cells = (
                    <>
                      <td className="whitespace-nowrap py-3 pr-5">
                        <span className="flex items-center gap-3.5">
                          <CashDayTile open={s.status === "open"} />
                          <span>
                            <span className={`block font-medium ${panelStrongClass}`}>
                              {day}
                            </span>
                            <span className={`block text-caption ${panelMutedClass}`}>
                              {prettyReportWeekdayLabel(s.business_day, today)}
                            </span>
                          </span>
                        </span>
                      </td>
                      <td className="w-full max-w-0 py-3 pr-4">
                        <span className={`block truncate ${panelStrongClass}`}>
                          {s.status === "open" ? (
                            <StatusDot tone="amber">Abierta</StatusDot>
                          ) : (
                            ((s.closed_by && profileLabel.get(s.closed_by)) ?? "—")
                          )}
                        </span>
                        {note ? (
                          <span
                            className={`block truncate text-caption ${panelMutedClass}`}
                            title={note}
                          >
                            {note}
                          </span>
                        ) : null}
                      </td>
                      <MoneyCell cents={s.sales_transfer_cents} />
                      <MoneyCell cents={s.sales_card_cents} />
                      <MoneyCell cents={s.expected_cash_cents} />
                      <MoneyCell cents={s.counted_cash_cents} />
                      <td className={`py-3 pr-4 ${panelStrongClass}`}>
                        {s.cash_difference_cents == null ? (
                          "—"
                        ) : (
                          <CashDifference diff={s.cash_difference_cents} />
                        )}
                      </td>
                      <td className={`py-3 text-right ${panelMutedClass}`}>
                        {s.units_sold ?? "—"}
                      </td>
                    </>
                  );
                  return s.status === "closed" ? (
                    <ClickableTableRow
                      key={s.id}
                      href={`/admin/caja/${s.id}`}
                      ariaLabel={`Ver cierre del ${day}`}
                      className={panelRowClass}
                    >
                      {cells}
                    </ClickableTableRow>
                  ) : (
                    <tr key={s.id} className={panelRowClass}>
                      {cells}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <AdminPagination
            page={page}
            pageSize={PAGE_SIZE}
            total={sessionsTotal}
            buildHref={buildPageHref}
          />
        </section>
      )}
    </div>
  );
}
