const YMD = /^\d{4}-\d{2}-\d{2}$/;

/** Zona horaria de la tienda para agrupar ventas y reportes por día calendario local. */
export const REPORT_STORE_TIME_ZONE = "America/Bogota";

export function isValidYmd(s: string): boolean {
  if (!YMD.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
  );
}

/** Día calendario `YYYY-MM-DD` en la tienda (p. ej. Colombia) a partir de un instante ISO. */
export function reportCalendarDayKeyFromIso(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: REPORT_STORE_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

/** Mes calendario `YYYY-MM` en la tienda (para series mensuales). */
export function reportYearMonthFromIso(iso: string): string {
  const ymd = reportCalendarDayKeyFromIso(iso);
  return ymd.length >= 7 ? ymd.slice(0, 7) : "";
}

/** Hoy como `YYYY-MM-DD` en la zona de la tienda (para filtros por defecto y “Hoy”). */
export function todayYmdInReportStore(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: REPORT_STORE_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/**
 * Instante usado solo para formatear etiquetas (mediodía civil en tienda).
 * Fijo UTC+17h sobre Y-M-D = mediodía en Colombia (UTC−5, sin DST).
 * Si cambiás `REPORT_STORE_TIME_ZONE` fuera de −05, generalizar con librería TZ.
 */
function noonOnStoreCalendarYmdAsUtcMs(y: number, m: number, d: number): number {
  return Date.UTC(y, m - 1, d, 17, 0, 0);
}

function addOneCalendarDayYmd(ymd: string): string {
  const [ys, ms, ds] = ymd.split("-");
  const y = Number(ys);
  const mo = Number(ms);
  const d = Number(ds);
  if (!y || !mo || !d) return ymd;
  const next = new Date(noonOnStoreCalendarYmdAsUtcMs(y, mo, d) + 86_400_000);
  return reportCalendarDayKeyFromIso(next.toISOString());
}

/** Cantidad de días calendario (inclusivos) del reporte por defecto sin `from`/`to` en la URL. */
export const REPORT_DEFAULT_RANGE_DAY_COUNT = 7;

/** Por encima de este span no se cargan líneas de pedido para ingresos/ganancia del periodo (solo totales). */
export const REPORT_LINE_DETAIL_MAX_DAYS = 31;

/** Suma o resta días calendario en la zona de la tienda (mismo ancla que el resto de reportes). */
export function addCalendarDaysReport(ymd: string, deltaDays: number): string {
  if (!isValidYmd(ymd)) return ymd;
  const delta = Math.trunc(Number(deltaDays));
  if (!delta) return ymd;
  const [ys, ms, ds] = ymd.split("-").map(Number);
  if (!ys || !ms || !ds) return ymd;
  const nextMs = noonOnStoreCalendarYmdAsUtcMs(ys, ms, ds) + delta * 86_400_000;
  return reportCalendarDayKeyFromIso(new Date(nextMs).toISOString());
}

/**
 * Interpreta `from` / `to` en la URL (fechas de calendario de la tienda, sin hora).
 * Sin params válidos: solo el día de hoy (`todayYmd`).
 */
export function parseReportRangeFromSearchParams(
  sp: Record<string, string | string[] | undefined>,
  todayYmd: string,
): { from: string; to: string } {
  const fromRaw = typeof sp.from === "string" ? sp.from.trim() : "";
  const toRaw = typeof sp.to === "string" ? sp.to.trim() : "";

  if (isValidYmd(fromRaw) && isValidYmd(toRaw)) {
    let from = fromRaw;
    let to = toRaw;
    if (from > to) [from, to] = [to, from];
    return { from, to };
  }
  if (isValidYmd(fromRaw) && !toRaw) {
    return { from: fromRaw, to: fromRaw };
  }
  if (isValidYmd(toRaw) && !fromRaw) {
    return { from: toRaw, to: toRaw };
  }
  return { from: todayYmd, to: todayYmd };
}

/** Modo del resumen: ventas del periodo vs posición de la tienda (caja + egresos). */
export type ReportVista = "dia" | "tienda";

/**
 * Interpreta `vista` en la URL.
 * Por defecto `tienda` (cómo va la tienda / mes en curso).
 * `vista=dia` = por periodo (fechas libres).
 */
export function parseReportVistaFromSearchParams(
  sp: Record<string, string | string[] | undefined>,
): ReportVista {
  const raw = typeof sp.vista === "string" ? sp.vista.trim().toLowerCase() : "";
  if (raw === "dia" || raw === "periodo" || raw === "day" || raw === "period") {
    return "dia";
  }
  return "tienda";
}

/**
 * Mes en curso hasta hoy (calendario tienda).
 * Usado por la vista «Cómo va la tienda» cuando el mes seleccionado es el actual.
 */
export function reportMonthToDateRange(todayYmd: string): {
  from: string;
  to: string;
} {
  const ym = todayYmd.slice(0, 7);
  const bounds = monthYmdBounds(ym);
  if (!bounds) return { from: todayYmd, to: todayYmd };
  return { from: bounds.from, to: todayYmd };
}

/**
 * Interpreta `mes=YYYY-MM` en la URL (vista Cómo va la tienda).
 * Por defecto el mes en curso; no permite meses futuros.
 */
export function parseReportTiendaMonthFromSearchParams(
  sp: Record<string, string | string[] | undefined>,
  todayYmd: string,
): string {
  const currentYm = todayYmd.slice(0, 7);
  const raw = typeof sp.mes === "string" ? sp.mes.trim() : "";
  if (!isValidYearMonth(raw) || raw > currentYm) return currentYm;
  return raw;
}

/**
 * Rango de «Cómo va la tienda» para un mes:
 * - mes actual → del 1 hasta hoy
 * - mes pasado → mes completo
 */
export function reportTiendaMonthRange(
  yearMonth: string,
  todayYmd: string,
): { from: string; to: string } {
  const currentYm = todayYmd.slice(0, 7);
  const ym =
    isValidYearMonth(yearMonth) && yearMonth <= currentYm
      ? yearMonth
      : currentYm;
  if (ym === currentYm) return reportMonthToDateRange(todayYmd);
  const bounds = monthYmdBounds(ym);
  if (!bounds) return reportMonthToDateRange(todayYmd);
  return bounds;
}

/** Últimos N meses inclusive hasta `endYm` (más reciente primero). */
export function recentYearMonthsInclusive(
  endYm: string,
  count: number,
): string[] {
  if (!isValidYearMonth(endYm) || count < 1) return [];
  const out: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const ym = addYearMonths(endYm, -i);
    if (!ym) break;
    out.push(ym);
  }
  return out;
}

/** Etiqueta: «septiembre · hasta hoy». */
export function prettyReportMonthToDateLabel(todayYmd: string): string {
  const ym = todayYmd.slice(0, 7);
  if (!isValidYearMonth(ym)) return "Mes en curso";
  const [y, mo] = ym.split("-").map(Number);
  const inst = new Date(noonOnStoreCalendarYmdAsUtcMs(y, mo, 1));
  const month = new Intl.DateTimeFormat("es-CO", {
    timeZone: REPORT_STORE_TIME_ZONE,
    month: "long",
  }).format(inst);
  return `${month} · hasta hoy`;
}

/** Gráfico de reportes: `REPORT_DEFAULT_RANGE_DAY_COUNT` días calendario terminando en `rangeTo` (inclusive). */
export function reportChartDayRange(rangeToYmd: string): {
  chartFrom: string;
  chartTo: string;
} {
  const chartTo = rangeToYmd;
  const span = Math.max(1, REPORT_DEFAULT_RANGE_DAY_COUNT) - 1;
  const chartFrom = addCalendarDaysReport(chartTo, -span);
  return { chartFrom, chartTo };
}

/** Ventana de tendencia: 7 días hasta hoy vs los 7 días anteriores (14 días de fetch). */
export function reportSalesTrendWeekRanges(todayYmd: string): {
  currentFrom: string;
  currentTo: string;
  priorFrom: string;
  priorTo: string;
  /** Para RPC: incluye ambas semanas. */
  chartFrom: string;
  chartTo: string;
} {
  const currentTo = todayYmd;
  const span = Math.max(1, REPORT_DEFAULT_RANGE_DAY_COUNT) - 1;
  const currentFrom = addCalendarDaysReport(currentTo, -span);
  const priorTo = addCalendarDaysReport(currentFrom, -1);
  const priorFrom = addCalendarDaysReport(priorTo, -span);
  return {
    currentFrom,
    currentTo,
    priorFrom,
    priorTo,
    chartFrom: priorFrom,
    chartTo: currentTo,
  };
}

/** Unión del periodo del reporte y la ventana del gráfico (para pedidos y egresos). */
export function reportDataFetchYmdRange(
  rangeFrom: string,
  rangeTo: string,
  chartFrom: string,
  chartTo: string,
): { fetchFrom: string; fetchTo: string } {
  return {
    fetchFrom: rangeFrom < chartFrom ? rangeFrom : chartFrom,
    fetchTo: rangeTo > chartTo ? rangeTo : chartTo,
  };
}

/**
 * Lista cada `YYYY-MM-DD` entre `from` y `to` (inclusive), como días calendario en `REPORT_STORE_TIME_ZONE`.
 * Debe coincidir con `reportCalendarDayKeyFromIso` para pedidos/gastos.
 */
export function dayKeysInclusiveReport(from: string, to: string): string[] {
  const out: string[] = [];
  if (!isValidYmd(from) || !isValidYmd(to)) return out;
  let cur = from <= to ? from : to;
  const end = from <= to ? to : from;
  while (cur <= end) {
    out.push(cur);
    cur = addOneCalendarDayYmd(cur);
  }
  return out;
}

/** Días inclusivos entre dos YMD de calendario tienda. */
export function reportRangeDayCountInclusive(from: string, to: string): number {
  return dayKeysInclusiveReport(from, to).length;
}

/** @deprecated Usar `dayKeysInclusiveReport`; se mantiene alias para no romper imports viejos. */
export const dayKeysInclusiveUtc = dayKeysInclusiveReport;

export function dayInRange(dayKey: string, from: string, to: string): boolean {
  return dayKey >= from && dayKey <= to;
}

/**
 * Intervalo semiabierto `[gte, lt)` en ISO UTC para filtrar `timestamptz` alineado a días
 * calendario en `REPORT_STORE_TIME_ZONE` (Colombia: medianoche local = 05:00 UTC).
 * Cubre todo el último día hasta 23:59:59.999 local.
 */
export function createdAtBoundsForReportYmdRange(
  fromYmd: string,
  toYmd: string,
): { gte: string; lt: string } | null {
  if (!isValidYmd(fromYmd) || !isValidYmd(toYmd)) return null;
  const [yf, mf, df] = fromYmd.split("-").map(Number);
  const [yt, mt, dt] = toYmd.split("-").map(Number);
  if (!yf || !mf || !df || !yt || !mt || !dt) return null;
  const lo = fromYmd <= toYmd ? { y: yf, m: mf, d: df } : { y: yt, m: mt, d: dt };
  const hi = fromYmd <= toYmd ? { y: yt, m: mt, d: dt } : { y: yf, m: mf, d: df };
  const gteMs = Date.UTC(lo.y, lo.m - 1, lo.d, 5, 0, 0, 0);
  const ltMs = Date.UTC(hi.y, hi.m - 1, hi.d + 1, 5, 0, 0, 0);
  return {
    gte: new Date(gteMs).toISOString(),
    lt: new Date(ltMs).toISOString(),
  };
}

/** Etiqueta corta en español para un `YYYY-MM-DD` de calendario tienda (eje X del gráfico). */
export function prettyReportDayShortLabel(ymd: string): string {
  if (!isValidYmd(ymd)) return ymd;
  const [y, mo, d] = ymd.split("-").map(Number);
  if (!y || !mo || !d) return ymd;
  const inst = new Date(noonOnStoreCalendarYmdAsUtcMs(y, mo, d));
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: REPORT_STORE_TIME_ZONE,
    day: "numeric",
    month: "short",
  }).format(inst);
}

function formatStoreCalendarYmd(
  ymd: string,
  options: Intl.DateTimeFormatOptions,
): string {
  if (!isValidYmd(ymd)) return ymd;
  const [y, mo, d] = ymd.split("-").map(Number);
  if (!y || !mo || !d) return ymd;
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: REPORT_STORE_TIME_ZONE,
    ...options,
  }).format(new Date(noonOnStoreCalendarYmdAsUtcMs(y, mo, d)));
}

/** «31 de diciembre», para leer la fecha sin abreviar. */
export function prettyReportDayLabel(ymd: string): string {
  return formatStoreCalendarYmd(ymd, { day: "numeric", month: "long" });
}

/** «Jueves»; con el año si no es el de `todayYmd`: «Jueves, 2026». */
export function prettyReportWeekdayLabel(ymd: string, todayYmd: string): string {
  const weekday = formatStoreCalendarYmd(ymd, { weekday: "long" });
  const label = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  const year = ymd.slice(0, 4);
  return year === todayYmd.slice(0, 4) ? label : `${label}, ${year}`;
}

export function prettyReportPeriodLabel(
  from: string,
  to: string,
  todayYmd: string,
): string {
  const fmtLong = (ymd: string) => {
    const [y, mo, d] = ymd.split("-").map(Number);
    if (!y || !mo || !d) return ymd;
    const inst = new Date(noonOnStoreCalendarYmdAsUtcMs(y, mo, d));
    return new Intl.DateTimeFormat("es-CO", {
      timeZone: REPORT_STORE_TIME_ZONE,
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(inst);
  };
  const fmtShort = (ymd: string, withYear: boolean) => {
    const [y, mo, d] = ymd.split("-").map(Number);
    if (!y || !mo || !d) return ymd;
    const inst = new Date(noonOnStoreCalendarYmdAsUtcMs(y, mo, d));
    return new Intl.DateTimeFormat("es-CO", {
      timeZone: REPORT_STORE_TIME_ZONE,
      day: "numeric",
      month: "short",
      ...(withYear ? { year: "numeric" } : {}),
    }).format(inst);
  };

  if (from === to) {
    if (from === todayYmd) return "Hoy";
    return fmtLong(from);
  }
  const a = fmtShort(from, false);
  const b = fmtShort(to, true);
  return `${a} – ${b}`;
}

const YM = /^\d{4}-(0[1-9]|1[0-2])$/;

/** `YYYY-MM` válido para exportes mensuales. */
export function isValidYearMonth(s: string): boolean {
  return YM.test(s.trim());
}

/** Primer y último día calendario del mes (tienda), inclusive. */
export function monthYmdBounds(yearMonth: string): { from: string; to: string } | null {
  if (!isValidYearMonth(yearMonth)) return null;
  const [ys, ms] = yearMonth.split("-");
  const y = Number(ys);
  const m = Number(ms);
  if (!y || m < 1 || m > 12) return null;
  const from = `${yearMonth}-01`;
  const lastDay = new Date(y, m, 0).getDate();
  const to = `${yearMonth}-${String(lastDay).padStart(2, "0")}`;
  return { from, to };
}

const MONTH_NAMES_UPPER = [
  "",
  "ENERO",
  "FEBRERO",
  "MARZO",
  "ABRIL",
  "MAYO",
  "JUNIO",
  "JULIO",
  "AGOSTO",
  "SEPTIEMBRE",
  "OCTUBRE",
  "NOVIEMBRE",
  "DICIEMBRE",
] as const;

/** Etiqueta tipo Excel ALEYA: `ABRIL`, `MAYO`, … */
export function monthAleyaLabel(yearMonth: string): string {
  if (!isValidYearMonth(yearMonth)) return "PERIODO";
  const m = Number(yearMonth.split("-")[1]);
  return MONTH_NAMES_UPPER[m] ?? "PERIODO";
}

/** Etiqueta legible: «abril de 2026». */
export function prettyYearMonthLabel(yearMonth: string): string {
  if (!isValidYearMonth(yearMonth)) return yearMonth;
  const [y, mo] = yearMonth.split("-").map(Number);
  const inst = new Date(noonOnStoreCalendarYmdAsUtcMs(y, mo, 1));
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: REPORT_STORE_TIME_ZONE,
    month: "long",
    year: "numeric",
  }).format(inst);
}

/** Mes calendario actual en tienda como `YYYY-MM`. */
export function currentYearMonthInReportStore(now: Date = new Date()): string {
  return reportYearMonthFromIso(now.toISOString()) || todayYmdInReportStore(now).slice(0, 7);
}

/** Suma o resta meses calendario a un `YYYY-MM`. */
export function addYearMonths(yearMonth: string, deltaMonths: number): string | null {
  if (!isValidYearMonth(yearMonth)) return null;
  const [ys, ms] = yearMonth.split("-").map(Number);
  if (!ys || !ms) return null;
  const idx = ys * 12 + (ms - 1) + Math.trunc(deltaMonths);
  if (idx < 0) return null;
  const y = Math.floor(idx / 12);
  const m = (idx % 12) + 1;
  return `${y}-${String(m).padStart(2, "0")}`;
}

/**
 * Lista inclusiva de meses `YYYY-MM` entre `fromYm` y `toYm` (ordenados).
 * Máximo 24 meses para evitar exports enormes.
 */
export function yearMonthsInclusive(
  fromYm: string,
  toYm: string,
  maxMonths = 24,
): string[] | null {
  if (!isValidYearMonth(fromYm) || !isValidYearMonth(toYm)) return null;
  let a = fromYm;
  let b = toYm;
  if (a > b) {
    const t = a;
    a = b;
    b = t;
  }
  const out: string[] = [];
  let cur: string | null = a;
  while (cur && cur <= b) {
    out.push(cur);
    if (out.length > maxMonths) return null;
    cur = addYearMonths(cur, 1);
  }
  return out;
}
