"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logAdminActivity } from "@/lib/admin-activity-log";
import {
  claimAdminFormToken,
  readSubmissionToken,
} from "@/lib/admin-form-token";
import {
  adjustedCloseAfterLateExpenses,
  LATE_EXPENSE_MAX_CENTS,
  LATE_EXPENSE_REASON_MIN_LENGTH,
} from "@/lib/cash-late-expense";
import { expensePaymentAffectsDailyCashDrawer } from "@/lib/expenses-constants";
import { formatCop } from "@/lib/money";
import { jobRoleSkipsCashRegister } from "@/lib/admin-permissions";
import { requireAdminPermission } from "@/lib/require-admin-permission";
import {
  fetchStoreExpenseConcepts,
  isConceptAllowedForKind,
} from "@/lib/store-expense-concepts";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function back(sessionId: string, error?: string): never {
  const q = error ? `?late=${encodeURIComponent(error)}` : "";
  redirect(`/admin/caja/${sessionId}${q}`);
}

export async function addExpenseToClosedCashSession(formData: FormData) {
  const perm = await requireAdminPermission("caja_gestionar");
  if (!jobRoleSkipsCashRegister(perm.jobRole) || !perm.permissions.egresos_crear) {
    const sessionId = String(formData.get("session_id") ?? "").trim();
    if (UUID_RE.test(sessionId)) back(sessionId, "forbidden");
    redirect("/admin/caja?error=forbidden");
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const sessionId = String(formData.get("session_id") ?? "").trim();
  if (!UUID_RE.test(sessionId)) redirect("/admin/caja");

  const reason = String(formData.get("reason") ?? "").trim();
  if (reason.length < LATE_EXPENSE_REASON_MIN_LENGTH) back(sessionId, "reason");

  const amount = Math.floor(Number(formData.get("amount_cents") ?? 0));
  if (!Number.isFinite(amount) || amount <= 0 || amount > LATE_EXPENSE_MAX_CENTS) {
    back(sessionId, "amount");
  }

  const kindRaw = String(formData.get("expense_kind") ?? "").trim();
  if (kindRaw !== "gasto" && kindRaw !== "egreso") back(sessionId, "kind");

  const payment = String(formData.get("payment_method") ?? "").trim().toLowerCase();
  if (
    payment !== "efectivo" &&
    payment !== "transferencia" &&
    payment !== "tarjeta" &&
    payment !== "otro"
  ) {
    back(sessionId, "payment");
  }

  const conceptId = String(formData.get("concept_id") ?? "").trim();
  const customText = String(formData.get("custom_concept") ?? "").trim();
  const catalog = await fetchStoreExpenseConcepts(supabase, { activeOnly: true });
  const conceptRow = catalog.find((row) => row.id === conceptId);
  if (
    !conceptRow ||
    !isConceptAllowedForKind(conceptRow, kindRaw) ||
    conceptRow.special_key === "personal_turnos" ||
    conceptRow.special_key === "supplier_payment"
  ) {
    back(sessionId, "concept");
  }

  let concept = conceptRow.name;
  if (conceptRow.allows_custom_text) {
    if (customText.length < 2) back(sessionId, "concept");
    concept = customText;
  }

  const { data: session, error: sessionErr } = await supabase
    .from("cash_register_sessions")
    .select(
      "id,status,business_day,cash_register_id,expected_cash_cents,counted_cash_cents",
    )
    .eq("id", sessionId)
    .maybeSingle();

  if (sessionErr || !session || session.status !== "closed") {
    back(sessionId, "session");
  }

  const businessDay = String(session.business_day).slice(0, 10);
  let laterQuery = supabase
    .from("cash_register_sessions")
    .select("id")
    .eq("status", "closed")
    .gt("business_day", businessDay)
    .limit(1);
  if (session.cash_register_id) {
    laterQuery = laterQuery.eq("cash_register_id", session.cash_register_id);
  } else {
    laterQuery = laterQuery.is("cash_register_id", null);
  }
  const { data: later } = await laterQuery;
  if (later && later.length > 0) back(sessionId, "sealed");

  const claim = await claimAdminFormToken(
    supabase,
    readSubmissionToken(formData),
    `cash_late_expense:${sessionId}`,
  );
  if (claim === "duplicate") back(sessionId);
  if (claim === "error") back(sessionId, "token");

  const { data: existing } = await supabase
    .from("store_expenses")
    .select("amount_cents,payment_method,is_cancelled")
    .eq("cash_register_session_id", sessionId)
    .eq("recorded_after_close", true);

  const before = adjustedCloseAfterLateExpenses({
    expectedCashCents: Number(session.expected_cash_cents ?? 0),
    countedCashCents: Number(session.counted_cash_cents ?? 0),
    lateLines: existing ?? [],
  });

  const now = new Date().toISOString();
  const { data: row, error } = await supabase
    .from("store_expenses")
    .insert({
      concept,
      amount_cents: amount,
      category:
        conceptRow.category || (kindRaw === "egreso" ? "impuestos" : "operativo"),
      payment_method: payment,
      notes: null,
      expense_date: businessDay,
      expense_kind: kindRaw,
      expense_scope: "diario",
      cash_register_session_id: sessionId,
      recorded_after_close: true,
      after_close_reason: reason,
      after_close_by: user.id,
      after_close_at: now,
    })
    .select("id")
    .single();

  if (error || !row?.id) {
    console.error("addExpenseToClosedCashSession", error);
    back(sessionId, "db");
  }

  const after = adjustedCloseAfterLateExpenses({
    expectedCashCents: Number(session.expected_cash_cents ?? 0),
    countedCashCents: Number(session.counted_cash_cents ?? 0),
    lateLines: [
      ...(existing ?? []),
      { amount_cents: amount, payment_method: payment, is_cancelled: false },
    ],
  });

  const touchesDrawer = expensePaymentAffectsDailyCashDrawer(payment);
  await logAdminActivity(supabase, {
    actorId: user.id,
    actionType: "cash_session_late_expense",
    entityType: "cash_session",
    entityId: sessionId,
    summary: `Gasto posterior al cierre · ${concept} · ${formatCop(amount)}`,
    metadata: {
      expense_id: row.id,
      business_day: businessDay,
      concept,
      expense_kind: kindRaw,
      payment_method: payment,
      amount_cents: amount,
      reason,
      affects_cash_drawer: touchesDrawer,
      original_difference_cents:
        Number(session.counted_cash_cents ?? 0) -
        Number(session.expected_cash_cents ?? 0),
      adjusted_difference_before_cents: before.adjustedDifferenceCents,
      adjusted_difference_after_cents: after.adjustedDifferenceCents,
    },
  });

  revalidatePath("/admin/caja");
  revalidatePath(`/admin/caja/${sessionId}`);
  revalidatePath("/admin/egresos");
  revalidatePath(`/admin/egresos/${row.id}`);
  revalidatePath("/admin/actividades");
  back(sessionId, "ok");
}
