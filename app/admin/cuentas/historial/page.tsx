import { AdminModuleHeader } from "@/components/admin/AdminModuleHeader";
import { ListFiltersBar } from "@/components/admin/ListFiltersBar";
import { todayYmdInReportStore } from "@/lib/admin-report-range";
import { dayAndAge } from "@/lib/day-age";
import { panelMutedClass, panelStrongClass, panelThClass } from "@/lib/panel-styles";
import { fetchPlatformAccounts, fetchPlatformEvents } from "@/lib/platform-data";
import { requirePlatformOperator } from "@/lib/platform-operator-actions";
import {
  platformCellClass,
  platformRowClass,
  platformTableClass,
  platformTheadClass,
  searchable,
} from "@/lib/platform-table";
import { formatStoreTimeHourMinute } from "@/lib/store-datetime-format";

export const dynamic = "force-dynamic";

export default async function AdminPlataformaHistorialPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp = await searchParams;
  const { service } = await requirePlatformOperator();
  const today = todayYmdInReportStore();
  const [accounts, events] = await Promise.all([
    fetchPlatformAccounts(service),
    fetchPlatformEvents(service),
  ]);
  const nameById = new Map(accounts.map((account) => [account.id, account.tradeName]));
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const rows = events.filter(
    (event) =>
      !q ||
      searchable(`${nameById.get(event.tenantId)} ${event.summary} ${event.actor}`).includes(
        searchable(q),
      ),
  );

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <AdminModuleHeader
        title="Historial"
        subtitle="Los cambios hechos desde la administración de Berea"
      />
      <ListFiltersBar initialQ={q} placeholder="Negocio, cambio o persona" />
      <section className="mt-3">
        {rows.length === 0 ? (
          <p className={`py-16 text-center text-body ${panelMutedClass}`}>
            {q ? `No hay cambios que coincidan con «${q}».` : "Todavía no hay cambios."}
          </p>
        ) : (
          <table className={platformTableClass}>
            <thead className={platformTheadClass}>
              <tr>
                <th scope="col" className={`${panelThClass} w-[22%]`}>Cuenta</th>
                <th scope="col" className={`${panelThClass} w-[40%]`}>Cambio</th>
                <th scope="col" className={panelThClass}>Quién</th>
                <th scope="col" className={panelThClass}>Cuándo</th>
              </tr>
            </thead>
            <tbody className="max-md:block">
              {rows.map((event) => (
                <tr key={event.id} className={platformRowClass}>
                  <td className={`${platformCellClass} text-body font-medium ${panelStrongClass}`}>
                    {nameById.get(event.tenantId)}
                  </td>
                  <td
                    className={`${platformCellClass} break-words text-body max-md:order-3 max-md:col-span-2 ${panelStrongClass}`}
                  >
                    {event.summary}
                  </td>
                  <td className={`${platformCellClass} text-body max-md:hidden ${panelMutedClass}`}>
                    {event.actor}
                  </td>
                  <td
                    className={`${platformCellClass} whitespace-nowrap text-body max-md:text-caption ${panelMutedClass}`}
                  >
                    {dayAndAge(event.createdAt, today)?.ago},{" "}
                    {formatStoreTimeHourMinute(event.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
