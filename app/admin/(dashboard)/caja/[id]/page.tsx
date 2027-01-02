import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { AdminModuleHeader } from "@/components/admin/AdminModuleHeader";
import { CashLateExpenseForm } from "@/components/admin/CashLateExpenseForm";
import {
  CashClosedMoneyGrid,
  CashDifference,
  CashExpensesReadonly,
  CashStockOutReadonly,
} from "@/components/admin/CashRegisterForms";
import { prettyReportDayShortLabel } from "@/lib/admin-report-range";
import { jobRoleSkipsCashRegister } from "@/lib/admin-permissions";
import {
  enrichStockOutLinesRemaining,
  fetchCashSessionById,
} from "@/lib/cash-register";
import {
  adjustedCloseAfterLateExpenses,
  type LateExpenseMoneyLine,
} from "@/lib/cash-late-expense";
import { resolveProfileName } from "@/lib/cash-close-report";
import { cashCloseReportRecipientsLabel } from "@/lib/email/send";
import {
  expenseKindLabel,
  expensePaymentMethodLabel,
  parseExpenseKind,
} from "@/lib/expenses-constants";
import { formatCop } from "@/lib/money";
import {
  panelMutedClass,
  panelRowClass,
  panelSectionTitleClass,
  panelStrongClass,
  panelWarnTextClass,
} from "@/lib/panel-styles";
import { requireAdminAnyPermission } from "@/lib/require-admin-permission";
import { formatStoreDateTime } from "@/lib/store-datetime-format";
import {
  fetchStoreExpenseConcepts,
  isConceptAllowedForKind,
} from "@/lib/store-expense-concepts";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminCajaDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const perm = await requireAdminAnyPermission(["caja_ver", "caja_gestionar"]);
  const { id } = await params;
  const sp = await searchParams;
  const reportRaw = typeof sp.report === "string" ? sp.report : undefined;
  const lateRaw = typeof sp.late === "string" ? sp.late : undefined;

  const supabase = await createSupabaseServerClient();
  const session = await fetchCashSessionById(supabase, id);
  if (!session) notFound();

  if (session.status === "open") {
    redirect("/admin/caja");
  }

  const registerRes = await supabase
    .from("cash_register_sessions")
    .select("cash_register_id")
    .eq("id", session.id)
    .maybeSingle();
  const registerId = registerRes.data?.cash_register_id
    ? String(registerRes.data.cash_register_id)
    : null;
  let laterQuery = supabase
    .from("cash_register_sessions")
    .select("id")
    .eq("status", "closed")
    .gt("business_day", session.business_day)
    .limit(1);
  laterQuery = registerId
    ? laterQuery.eq("cash_register_id", registerId)
    : laterQuery.is("cash_register_id", null);

  const [stockOutLines, closedByLabel, laterRes, lateRes, concepts] =
    await Promise.all([
      enrichStockOutLinesRemaining(supabase, session.stock_out_lines),
      resolveProfileName(supabase, session.closed_by),
      laterQuery,
      supabase
        .from("store_expenses")
        .select(
          "id,concept,amount_cents,payment_method,expense_kind,after_close_reason,after_close_by,after_close_at,is_cancelled",
        )
        .eq("cash_register_session_id", session.id)
        .eq("recorded_after_close", true)
        .order("after_close_at", { ascending: true }),
      fetchStoreExpenseConcepts(supabase, { activeOnly: true }),
    ]);

  const lateRows = lateRes.data ?? [];
  const actorNames = new Map<string, string>();
  await Promise.all(
    [...new Set(lateRows.map((row) => String(row.after_close_by ?? "")).filter(Boolean))].map(
      async (actorId) => {
        const name = await resolveProfileName(supabase, actorId);
        if (name) actorNames.set(actorId, name);
      },
    ),
  );
  const lateLines: LateExpenseMoneyLine[] = lateRows.map((row) => ({
    amount_cents: Number(row.amount_cents ?? 0),
    payment_method: String(row.payment_method ?? ""),
    is_cancelled: row.is_cancelled === true,
  }));
  const adjusted =
    session.expected_cash_cents != null && session.counted_cash_cents != null
      ? adjustedCloseAfterLateExpenses({
          expectedCashCents: session.expected_cash_cents,
          countedCashCents: session.counted_cash_cents,
          lateLines,
        })
      : null;
  const windowOpen = (laterRes.data ?? []).length === 0;
  const canAnnotate =
    windowOpen &&
    jobRoleSkipsCashRegister(perm.jobRole) &&
    Boolean(perm.permissions.caja_gestionar && perm.permissions.egresos_crear);
  const conceptChoices = concepts
    .filter(
      (concept) =>
        concept.special_key !== "personal_turnos" &&
        concept.special_key !== "supplier_payment" &&
        (isConceptAllowedForKind(concept, "gasto") ||
          isConceptAllowedForKind(concept, "egreso")),
    )
    .map((concept) => ({
      id: concept.id,
      name: concept.name,
      category: concept.category,
      appliesToGasto: concept.applies_to_gasto,
      appliesToEgreso: concept.applies_to_egreso,
      allowsCustomText: concept.allows_custom_text,
      defaultPayment: concept.default_payment_method,
    }));

  const dayLabel = prettyReportDayShortLabel(session.business_day);
  const diff = session.cash_difference_cents;

  const moneyRows = [
    { label: "Ventas en efectivo", value: session.sales_cash_cents },
    { label: "Transferencias", value: session.sales_transfer_cents },
    // Los cierres viejos no guardaron el datáfono aparte.
    ...(session.sales_card_cents != null
      ? [{ label: "Datáfono", value: session.sales_card_cents }]
      : []),
    {
      label: "Egresos",
      value:
        (session.expenses_cash_cents ?? 0) + (session.expenses_other_cents ?? 0),
    },
    { label: "Efectivo día anterior", value: session.opening_float_cents },
    { label: "Efectivo esperado", value: session.expected_cash_cents },
    { label: "Efectivo contado", value: session.counted_cash_cents },
  ];

  const lateBanner = lateExpenseMessage(lateRaw);

  const reportBanner =
    reportRaw === "sent"
      ? `Reporte enviado a ${cashCloseReportRecipientsLabel()}.`
      : reportRaw === "error"
        ? "No se pudo enviar el reporte. Revisa EMAIL_FROM / dominio en Resend."
        : reportRaw === "missing"
          ? "No hay cierre para reenviar."
          : null;

  return (
    <div className="w-full min-w-0 pb-8">
      <Link
        href="/admin/caja"
        className={`-ml-1 mb-2 inline-flex min-h-9 items-center gap-1 text-[15px] transition-colors hover:text-zinc-900 dark:hover:text-zinc-100 ${panelMutedClass}`}
      >
        <ChevronLeft className="size-4 shrink-0" strokeWidth={1.75} aria-hidden />
        Caja
      </Link>
      <AdminModuleHeader
        title={`Cierre del ${dayLabel}`}
        subtitle={
          <span className="inline-flex flex-wrap gap-x-4 gap-y-1">
            {diff != null ? <CashDifference diff={diff} /> : <span>Cerrada</span>}
            <span>Cerró {closedByLabel ?? "—"}</span>
          </span>
        }
      />

      {reportBanner ? (
        <p
          role="status"
          className={`mt-3 text-[15px] ${
            reportRaw === "sent" ? panelStrongClass : panelWarnTextClass
          }`}
        >
          {reportBanner}
        </p>
      ) : null}

      <div className="mt-7">
        <CashClosedMoneyGrid
          salesTotalCents={session.sales_total_cents}
          rows={moneyRows}
        />
      </div>

      {session.notes?.trim() ? (
        <div className={`mt-9 pt-7 ${panelRowClass}`}>
          <h2 className={panelSectionTitleClass}>Nota del cierre</h2>
          <p
            className={`mt-2 max-w-3xl whitespace-pre-line break-words text-[15px] leading-relaxed ${panelStrongClass}`}
          >
            {session.notes.trim()}
          </p>
        </div>
      ) : null}

      <div className={`mt-9 grid gap-x-14 gap-y-10 pt-7 lg:grid-cols-2 ${panelRowClass}`}>
        <CashStockOutReadonly lines={stockOutLines} />
        <CashExpensesReadonly lines={session.expense_lines} />
      </div>

      {canAnnotate || lateRows.length > 0 ? (
        <section className={`mt-9 pt-7 ${panelRowClass}`}>
          <h2 className={panelSectionTitleClass}>Gasto olvidado</h2>
          <p
            className={`mt-2 max-w-2xl text-[15px] leading-relaxed ${panelMutedClass}`}
          >
            El cierre no se reabre y el efectivo contado queda igual. Si se olvidó
            un gasto, un administrador lo anota aquí con el motivo. Queda aparte
            del cierre de esa noche, hasta que se cierre la caja siguiente.
          </p>
          {lateBanner ? (
            <p
              role="status"
              className={`mt-3 text-[15px] ${
                lateRaw === "ok" ? panelStrongClass : panelWarnTextClass
              }`}
            >
              {lateBanner}
            </p>
          ) : null}
          {lateRows.length > 0 ? (
            <ul className="mt-4">
              {lateRows.map((row) => {
                const cancelled = row.is_cancelled === true;
                const actorId = String(row.after_close_by ?? "");
                return (
                  <li key={String(row.id)} className={`py-3 text-[15px] ${panelRowClass}`}>
                    <p className="flex flex-wrap items-baseline justify-between gap-2">
                      <Link
                        href={`/admin/egresos/${row.id}`}
                        className={`font-medium text-zinc-900 hover:underline dark:text-zinc-100 ${
                          cancelled ? "line-through" : ""
                        }`}
                      >
                        {String(row.concept ?? "Gasto")}
                      </Link>
                      <span className="tabular-nums font-medium text-zinc-900 dark:text-zinc-100">
                        {formatCop(Number(row.amount_cents ?? 0))}
                      </span>
                    </p>
                    <p className={`mt-0.5 text-sm ${panelMutedClass}`}>
                      {expenseKindLabel(parseExpenseKind(row.expense_kind))}
                      {" · "}
                      {expensePaymentMethodLabel(String(row.payment_method ?? ""))}
                      {" · "}
                      {actorNames.get(actorId) ?? "Administrador"}
                      {row.after_close_at
                        ? ` · ${formatStoreDateTime(String(row.after_close_at), { dateStyle: "medium", timeStyle: "short" })}`
                        : ""}
                      {cancelled ? " · Anulado" : ""}
                    </p>
                    {row.after_close_reason ? (
                      <p className={`mt-1 ${panelMutedClass}`}>
                        {String(row.after_close_reason)}
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          ) : null}
          {adjusted && adjusted.lateCashCents > 0 ? (
            <p className={`mt-3 max-w-2xl text-[15px] ${panelStrongClass}`}>
              El conteo sigue en {formatCop(session.counted_cash_cents ?? 0)}.
              Con el efectivo anotado después, la diferencia queda{" "}
              {adjusted.adjustedDifferenceCents === 0
                ? "en cero"
                : adjusted.adjustedDifferenceCents > 0
                  ? `con sobrante de ${formatCop(adjusted.adjustedDifferenceCents)}`
                  : `con faltante de ${formatCop(Math.abs(adjusted.adjustedDifferenceCents))}`}
              . El cierre de arriba no cambia.
            </p>
          ) : null}
          {canAnnotate ? (
            <CashLateExpenseForm
              sessionId={session.id}
              submissionId={crypto.randomUUID()}
              concepts={conceptChoices}
              expectedCashCents={session.expected_cash_cents ?? 0}
              countedCashCents={session.counted_cash_cents ?? 0}
              existingLateCashCents={adjusted?.lateCashCents ?? 0}
            />
          ) : null}
        </section>
      ) : null}
    </div>
  );
}

function lateExpenseMessage(code: string | undefined): string | null {
  switch (code) {
    case "ok":
      return "Quedó anotado. El conteo de esa noche no se modificó.";
    case "forbidden":
      return "Solo un administrador puede anotar un gasto en un cierre ya hecho.";
    case "sealed":
      return "Esta caja ya quedó sellada: hay un cierre posterior.";
    case "reason":
      return "Escribe el motivo con un poco más de detalle.";
    case "amount":
      return "El monto debe ser mayor a cero y no pasar de $ 20.000.000.";
    case "concept":
      return "Elige un concepto del catálogo.";
    case "kind":
      return "Elige si es gasto o egreso.";
    case "payment":
      return "Elige el medio de pago.";
    case "session":
      return "Esta caja no está cerrada.";
    case "token":
      return "Vuelve a intentar. El formulario ya se había enviado.";
    case "db":
      return "No se pudo guardar. Si la caja siguiente ya cerró, este día quedó sellado.";
    default:
      return null;
  }
}
