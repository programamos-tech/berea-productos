import { formatCop } from "@/lib/money";
import {
  prettyReportDayShortLabel,
} from "@/lib/admin-report-range";

export type TicketTrendPoint = {
  /**
   * Clave estable: `YYYY-MM` (mes) o `YYYY-MM-DD` (día con ventas).
   */
  monthKey: string;
  /** Etiqueta corta en el eje X (p. ej. "11 may"). */
  labelX?: string;
  /** Texto para tooltip. */
  detail?: string;
  /** Día calendario tienda `YYYY-MM-DD` (serie diaria). */
  dayKey?: string;
  /** Ticket promedio del bucket (mes o día). */
  avgCents: number;
  /** Pedidos pagados en el bucket. */
  orderCount: number;
  /**
   * Reportes admin (serie diaria): egresos del mismo día (`expense_date` contable).
   * Si está definido, el gráfico puede mostrar ingresos vs egresos.
   */
  expenseCents?: number;
  /** Tendencia semanal: ingresos del día equivalente en la semana anterior. */
  priorWeekCents?: number;
  priorWeekDayKey?: string;
};

type DayTotal = { dayKey: string; totalCents: number; orderCount: number };

/** Ticket promedio por mes, a partir de los totales por día. */
export function averageTicketByMonth(days: DayTotal[]): TicketTrendPoint[] {
  const byMonth = new Map<string, { sum: number; n: number }>();
  for (const day of days) {
    const monthKey = day.dayKey.slice(0, 7);
    const cur = byMonth.get(monthKey) ?? { sum: 0, n: 0 };
    cur.sum += day.totalCents;
    cur.n += day.orderCount;
    byMonth.set(monthKey, cur);
  }
  return [...byMonth.keys()].sort().map((monthKey) => {
    const { sum, n } = byMonth.get(monthKey)!;
    return {
      monthKey,
      avgCents: n > 0 ? Math.round(sum / n) : 0,
      orderCount: n,
    };
  });
}

/** Ticket promedio de cada día con compras. */
export function averageTicketByDay(days: DayTotal[]): TicketTrendPoint[] {
  return days.map(({ dayKey, totalCents, orderCount }) => {
    const avgCents = orderCount > 0 ? Math.round(totalCents / orderCount) : 0;
    const labelX = prettyReportDayShortLabel(dayKey);
    return {
      monthKey: dayKey,
      labelX,
      dayKey,
      detail: `${labelX}: ticket prom. ${formatCop(avgCents)} · ${orderCount} venta${orderCount === 1 ? "" : "s"}`,
      avgCents,
      orderCount,
    };
  });
}

/**
 * Variación porcentual del ticket promedio del último mes con datos vs el mes anterior.
 * Devuelve `null` si no hay al menos dos meses o el anterior es 0.
 */
export function ticketTrendMonthOverMonthPercent(
  points: TicketTrendPoint[],
): number | null {
  if (points.length < 2) return null;
  const prev = points[points.length - 2]!.avgCents;
  const last = points[points.length - 1]!.avgCents;
  if (prev <= 0) return null;
  return Math.round(((last - prev) / prev) * 1000) / 10;
}
