import type { SupabaseClient } from "@supabase/supabase-js";
import {
  fetchOrderPaymentsInReportYmdWindow,
  fetchOrdersCreatedInReportYmdWindow,
} from "@/lib/admin-fetch-orders-for-report";
import {
  dayKeysInclusiveReport,
  REPORT_STORE_TIME_ZONE,
  reportRangeDayCountInclusive,
} from "@/lib/admin-report-range";
import {
  posPaymentBreakdownForOrder,
  type PosPaymentBreakdownRow,
} from "@/lib/pos-payment-breakdown";

/** Una fila por día de la semana del periodo; `counts` tiene una casilla por hora (0 a 23). */
export type ReportHourRow = { weekday: number; counts: number[] };

export type ReportPaymentUse = {
  id: "transfer" | "cash" | "card" | "online" | "mixed";
  label: string;
  /** Cobros hechos con ese medio; un pago mixto cuenta en los dos que usó. */
  count: number;
  cents: number;
};

export type ReportSpendGroup = {
  totalCents: number;
  /** De mayor a menor. */
  rows: { concept: string; cents: number }[];
};

export type ReportSpend = { gastos: ReportSpendGroup; egresos: ReportSpendGroup };

type OrderRow = PosPaymentBreakdownRow & { created_at: string };
type AbonoRow = { amount_cents: number; payment_method: string };
type ExpenseRow = {
  concept: string | null;
  amount_cents: number | null;
  expense_kind: string | null;
};

const PAYMENT_LABELS: Record<ReportPaymentUse["id"], string> = {
  transfer: "Transferencia",
  cash: "Efectivo",
  card: "Datáfono",
  online: "En línea",
  mixed: "Mixto sin detalle",
};

const storeClock = new Intl.DateTimeFormat("en-US", {
  timeZone: REPORT_STORE_TIME_ZONE,
  weekday: "short",
  hour: "2-digit",
  hourCycle: "h23",
});
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Lunes = 0. */
function weekdayOfYmd(ymd: string): number {
  return (new Date(`${ymd}T12:00:00Z`).getUTCDay() + 6) % 7;
}

/** Ventas pagadas por día de la semana y hora de la tienda. */
export function salesByHour(
  orders: Pick<OrderRow, "status" | "created_at">[],
  fromYmd: string,
  toYmd: string,
): ReportHourRow[] {
  const weekdays =
    reportRangeDayCountInclusive(fromYmd, toYmd) >= 7
      ? [0, 1, 2, 3, 4, 5, 6]
      : dayKeysInclusiveReport(fromYmd, toYmd).map(weekdayOfYmd);
  const rows = weekdays.map((weekday) => ({
    weekday,
    counts: Array.from({ length: 24 }, () => 0),
  }));
  const byWeekday = new Map(rows.map((row) => [row.weekday, row]));
  for (const order of orders) {
    if (order.status !== "paid") continue;
    const parts = storeClock.formatToParts(new Date(order.created_at));
    const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
    const row = byWeekday.get(WEEKDAYS.indexOf(part("weekday")));
    if (row) row.counts[Number(part("hour"))] += 1;
  }
  return rows;
}

/** Medios con los que entró la plata: ventas del periodo y abonos a créditos. */
export function paymentUse(
  orders: PosPaymentBreakdownRow[],
  abonos: AbonoRow[],
): ReportPaymentUse[] {
  const use = new Map<ReportPaymentUse["id"], ReportPaymentUse>();
  const add = (id: ReportPaymentUse["id"], cents: number) => {
    if (cents <= 0) return;
    const cur = use.get(id) ?? { id, label: PAYMENT_LABELS[id], count: 0, cents: 0 };
    cur.count += 1;
    cur.cents += cents;
    use.set(id, cur);
  };
  for (const order of orders) {
    const paid = posPaymentBreakdownForOrder(order);
    add("cash", paid.cashCents);
    add("transfer", paid.transferCents);
    add("card", paid.cardCents);
    add("mixed", paid.mixedCents);
    add("online", paid.otherCents);
  }
  for (const abono of abonos) {
    add(abono.payment_method === "cash" ? "cash" : "transfer", abono.amount_cents);
  }
  return [...use.values()].sort((a, b) => b.count - a.count || b.cents - a.cents);
}

/** Gastos y egresos por concepto, sin los anulados. */
export function spendByConcept(rows: ExpenseRow[]): ReportSpend {
  const groups = {
    gastos: new Map<string, { concept: string; cents: number }>(),
    egresos: new Map<string, { concept: string; cents: number }>(),
  };
  for (const row of rows) {
    const cents = Math.max(0, Math.round(Number(row.amount_cents ?? 0)));
    if (cents <= 0) continue;
    // «Personal Turnos — Nathaly» se suma con los demás turnos.
    const concept = String(row.concept ?? "").split(" — ")[0].trim() || "Sin concepto";
    const group = row.expense_kind === "egreso" ? groups.egresos : groups.gastos;
    const key = concept.toLowerCase();
    const cur = group.get(key) ?? { concept, cents: 0 };
    cur.cents += cents;
    group.set(key, cur);
  }
  const close = (group: Map<string, { concept: string; cents: number }>) => {
    const sorted = [...group.values()].sort((a, b) => b.cents - a.cents);
    return {
      totalCents: sorted.reduce((sum, row) => sum + row.cents, 0),
      rows: sorted,
    };
  };
  return { gastos: close(groups.gastos), egresos: close(groups.egresos) };
}

async function fetchExpenseRows(
  supabase: SupabaseClient,
  fromYmd: string,
  toYmd: string,
): Promise<ExpenseRow[]> {
  const pageSize = 1000;
  const out: ExpenseRow[] = [];
  for (let start = 0; ; start += pageSize) {
    const { data, error } = await supabase
      .from("store_expenses")
      .select("id,concept,amount_cents,expense_kind")
      .not("is_cancelled", "is", true)
      .gte("expense_date", fromYmd)
      .lte("expense_date", toYmd)
      .order("id")
      .range(start, start + pageSize - 1);
    if (error) throw new Error(error.message);
    out.push(...((data ?? []) as ExpenseRow[]));
    if ((data ?? []).length < pageSize) return out;
  }
}

export type AdminReportExtras = {
  hours: ReportHourRow[];
  payments: ReportPaymentUse[];
  spend: ReportSpend | null;
};

/** Horas de venta, medios de pago y gastos del periodo, para la sucursal activa. */
export async function fetchAdminReportExtras(
  supabase: SupabaseClient,
  opts: { from: string; to: string; includeSpend: boolean },
): Promise<AdminReportExtras> {
  const [orders, abonos, expenses] = await Promise.all([
    fetchOrdersCreatedInReportYmdWindow(
      supabase,
      opts.from,
      opts.to,
      "status,total_cents,created_at,wompi_reference,checkout_payment_method,pos_mixed_cash_cents,pos_mixed_transfer_cents",
    ),
    fetchOrderPaymentsInReportYmdWindow(supabase, opts.from, opts.to),
    opts.includeSpend ? fetchExpenseRows(supabase, opts.from, opts.to) : null,
  ]);
  const error = orders.error ?? abonos.error;
  if (error) throw new Error(error);
  const orderRows = orders.rows as unknown as OrderRow[];
  return {
    hours: salesByHour(orderRows, opts.from, opts.to),
    payments: paymentUse(orderRows, abonos.rows),
    spend: expenses ? spendByConcept(expenses) : null,
  };
}
