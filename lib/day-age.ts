import {
  prettyReportDayLabel,
  reportCalendarDayKeyFromIso,
  todayYmdInReportStore,
} from "@/lib/admin-report-range";

const DAY_MS = 86_400_000;

/** Fecha de la tienda en texto completo y en días («Hace 3 días»). */
export function dayAndAge(
  iso: string | null,
  today: string = todayYmdInReportStore(),
): { day: string; ago: string; days: number } | null {
  const ymd = iso ? reportCalendarDayKeyFromIso(iso) : "";
  if (!ymd) return null;
  const days = Math.max(
    0,
    Math.round((Date.parse(today) - Date.parse(ymd)) / DAY_MS),
  );
  const year = ymd.slice(0, 4);
  return {
    day: `${prettyReportDayLabel(ymd)}${year === today.slice(0, 4) ? "" : ` de ${year}`}`,
    ago: days === 0 ? "Hoy" : days === 1 ? "Ayer" : `Hace ${days} días`,
    days,
  };
}
