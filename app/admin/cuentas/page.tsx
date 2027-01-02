import Link from "next/link";
import { AdminModuleHeader } from "@/components/admin/AdminModuleHeader";
import { ListFiltersBar } from "@/components/admin/ListFiltersBar";
import { PlatformAccountsTable } from "@/components/admin/PlatformAccountsTable";
import { todayYmdInReportStore } from "@/lib/admin-report-range";
import { panelMutedClass, panelPrimaryBtnClass } from "@/lib/panel-styles";
import { fetchPlatformAccounts } from "@/lib/platform-data";
import { requirePlatformOperator } from "@/lib/platform-operator-actions";
import { searchable } from "@/lib/platform-table";

export const dynamic = "force-dynamic";

const FILTERS = [
  { value: "all", label: "Todas" },
  { value: "active", label: "Activas" },
  { value: "trial", label: "En prueba" },
  { value: "suspended", label: "Suspendidas" },
];

export default async function AdminCuentasPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; estado?: string }>;
}) {
  const sp = await searchParams;
  const { service } = await requirePlatformOperator();
  const accounts = await fetchPlatformAccounts(service);
  const filter = FILTERS.some((option) => option.value === sp.estado) ? sp.estado! : "all";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const rows = accounts.filter(
    (account) =>
      (filter === "all" || account.status === filter) &&
      (!q || searchable(`${account.tradeName} ${account.holderName}`).includes(searchable(q))),
  );

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <AdminModuleHeader
        icon="cuentas"
        title="Cuentas"
        subtitle="Los negocios que usan Berea"
        actions={
          <Link href="/empezar" className={`${panelPrimaryBtnClass} h-11`}>
            Nueva cuenta
          </Link>
        }
      />
      <ListFiltersBar
        initialQ={q}
        estado={filter}
        options={FILTERS}
        placeholder="Negocio o titular"
      />
      <section className="mt-3">
        {rows.length === 0 ? (
          <p className={`py-16 text-center text-body ${panelMutedClass}`}>
            {q ? `No hay cuentas que coincidan con «${q}».` : "No hay cuentas en este estado."}
          </p>
        ) : (
          <PlatformAccountsTable accounts={rows} today={todayYmdInReportStore()} />
        )}
      </section>
    </div>
  );
}
