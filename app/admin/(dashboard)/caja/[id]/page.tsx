import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CashLateExpenseForm } from "@/components/admin/CashLateExpenseForm";
import {
  CashClosedMoneyGrid,
  CashDiscrepancyBanner,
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
    {
      label: "Efectivo día anterior",
      value: session.opening_float_cents,
      kind: "fondo" as const,
    },
    {
      label: "Ventas totales",
      value: session.sales_total_cents,
      kind: "ventas" as const,
    },
    {
      label: "Ventas efectivo",
      value: session.sales_cash_cents,
      kind: "efectivo" as const,
    },
    {
      label: "Transferencias",
      value: session.sales_transfer_cents,
      kind: "transfer" as const,
    },
    // Los cierres viejos no guardaron el datáfono aparte.
    ...(session.sales_card_cents != null
      ? [
          {
            label: "Datáfono",
            value: session.sales_card_cents,
            kind: "card" as const,
          },
        ]
      : []),
    {
      label: "Egresos",
      value:
        (session.expenses_cash_cents ?? 0) + (session.expenses_other_cents ?? 0),
      kind: "egreso" as const,
    },
    {
      label: "Efectivo esperado",
      value: session.expected_cash_cents,
      kind: "esperado" as const,
    },
    {
      label: "Efectivo contado",
      value: session.counted_cash_cents,
      kind: "contado" as const,
    },
  ];

  const lateBanner = lateExpenseMessage(lateRaw);

  const reportBanner =
    reportRaw === "sent"
      ? `Reporte enviado a ${cashCloseReportRecipientsLabel()}.`
      : reportRaw === "error"
        ? "No se pudo enviar el reporte. Revisá EMAIL_FROM / dominio en Resend."
        : reportRaw === "missing"
          ? "No hay cierre para reenviar."
          : null;

  return (
    <div className="flex w-full max-w-none flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-2 gap-y-2">
        <div className="min-w-0">
          <p className="text-[11px] text-zinc-500">
            <Link
              href="/admin/caja"
              className="hover:text-zinc-800 dark:hover:text-zinc-200"
            >
              Caja
            </Link>
            <span className="mx-1.5 text-zinc-400">/</span>
            {dayLabel}
          </p>
          <h1 className="mt-0.5 text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 sm:text-xl">
            Registro del {dayLabel}
          </h1>
          <p className="mt-0.5 text-xs text-zinc-500">
            Cerrado por{" "}
            <span className="font-medium text-zinc-700 dark:text-zinc-300">
              {closedByLabel ?? "—"}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Link
            href="/admin/caja"
            className="inline-flex size-8 items-center justify-center rounded-lg border border-zinc-300 bg-white text-zinc-700 transition hover:border-zinc-400 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-zinc-600 dark:hover:bg-zinc-800"
            title="Volver"
            aria-label="Volver a caja"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              className="size-4"
              aria-hidden
            >
              <path
                d="m15 18-6-6 6-6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
          <span className="inline-flex items-center rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.08em] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
            Cerrada
          </span>
        </div>
      </header>

      {reportBanner ? (
        <p
          className={`text-sm ${
            reportRaw === "sent"
              ? "text-emerald-700 dark:text-emerald-400"
              : "text-amber-700 dark:text-amber-300"
          }`}
        >
          {reportBanner}
        </p>
      ) : null}

      {diff != null ? (
        <CashDiscrepancyBanner
          diff={diff}
          notes={session.notes}
        />
      ) : session.notes ? (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          <span className="font-medium text-zinc-800 dark:text-zinc-200">
            Nota:{" "}
          </span>
          {session.notes}
        </p>
      ) : null}

      <div className="border-t border-zinc-200/70 pt-4 dark:border-zinc-800">
        <CashClosedMoneyGrid
          rows={moneyRows}
          cashDifferenceCents={diff}
        />
      </div>

      <div className="grid gap-6 border-t border-zinc-200/70 pt-4 dark:border-zinc-800 lg:grid-cols-2 lg:gap-8">
        <CashStockOutReadonly lines={stockOutLines} />
        <div className="lg:border-l lg:border-zinc-200/70 lg:pl-8 dark:lg:border-zinc-800">
          <CashExpensesReadonly lines={session.expense_lines} />
        </div>
      </div>

      {canAnnotate || lateRows.length > 0 ? (
        <section className="border-t border-zinc-200/70 pt-4 dark:border-zinc-800">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Gasto olvidado
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-zinc-500">
            El cierre no se reabre y el efectivo contado queda igual. Si se
            olvidó un gasto, un administrador lo anota acá, con motivo. Queda
            aparte del cierre de esa noche, hasta que se cierre la caja
            siguiente.
          </p>
          {lateBanner ? (
            <p
              className={`mt-3 text-sm ${
                lateRaw === "ok"
                  ? "text-emerald-700 dark:text-emerald-400"
                  : "text-amber-700 dark:text-amber-300"
              }`}
            >
              {lateBanner}
            </p>
          ) : null}
          {lateRows.length > 0 ? (
            <ul className="mt-4 divide-y divide-zinc-200/70 dark:divide-zinc-800">
              {lateRows.map((row) => {
                const cancelled = row.is_cancelled === true;
                const actorId = String(row.after_close_by ?? "");
                return (
                  <li key={String(row.id)} className="py-3">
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
                    <p className="mt-0.5 text-xs text-zinc-500">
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
                      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                        {String(row.after_close_reason)}
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          ) : null}
          {adjusted && adjusted.lateCashCents > 0 ? (
            <p className="mt-3 text-sm text-zinc-700 dark:text-zinc-300">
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
      return "Escribí el motivo con un poco más de detalle.";
    case "amount":
      return "El monto tiene que ser mayor a cero y no pasar de $ 20.000.000.";
    case "concept":
      return "Elegí un concepto del catálogo.";
    case "kind":
      return "Elegí si es gasto o egreso.";
    case "payment":
      return "Elegí el medio de pago.";
    case "session":
      return "Esta caja no está cerrada.";
    case "token":
      return "Volvé a intentar. El formulario ya se había enviado.";
    case "db":
      return "No se pudo guardar. Si la caja siguiente ya cerró, este día quedó sellado.";
    default:
      return null;
  }
}
