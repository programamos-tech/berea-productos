import { AdminModuleHeader } from "@/components/admin/AdminModuleHeader";
import { ListFiltersBar } from "@/components/admin/ListFiltersBar";
import { AccountModulesButton } from "@/components/admin/OperatorAccountControls";
import { PlatformAccountCell } from "@/components/admin/PlatformAccountCell";
import { isAccountModuleEnabled, listedAccountModules } from "@/lib/admin-account-modules";
import { panelMutedClass, panelStrongClass, panelThClass } from "@/lib/panel-styles";
import { fetchPlatformAccounts } from "@/lib/platform-data";
import { requirePlatformOperator } from "@/lib/platform-operator-actions";
import {
  platformActionsClass,
  platformCellClass,
  platformRowClass,
  platformTableClass,
  platformTheadClass,
  searchable,
} from "@/lib/platform-table";

export const dynamic = "force-dynamic";

export default async function AdminPlataformaModulosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp = await searchParams;
  const { service } = await requirePlatformOperator();
  const accounts = await fetchPlatformAccounts(service);
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const rows = accounts
    .filter((account) => !q || searchable(account.tradeName).includes(searchable(q)))
    .map((account) => {
      const modules = listedAccountModules().map((mod) => ({
        id: mod.id,
        label: mod.label,
        enabled: isAccountModuleEnabled(account.disabledModules, mod.id),
      }));
      return { account, modules, off: modules.filter((mod) => !mod.enabled) };
    });

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <AdminModuleHeader title="Módulos" subtitle="Lo que tiene encendido cada cuenta" />
      <ListFiltersBar initialQ={q} placeholder="Negocio" />
      <section className="mt-3">
        {rows.length === 0 ? (
          <p className={`py-16 text-center text-body ${panelMutedClass}`}>
            No hay cuentas que coincidan con «{q}».
          </p>
        ) : (
          <table className={platformTableClass}>
            <thead className={platformTheadClass}>
              <tr>
                <th scope="col" className={`${panelThClass} w-[32%]`}>Cuenta</th>
                <th scope="col" className={panelThClass}>Encendidos</th>
                <th scope="col" className={`${panelThClass} w-[36%]`}>Apagados</th>
                <th scope="col" className={panelThClass}>
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody className="max-md:block">
              {rows.map(({ account, modules, off }) => (
                <tr key={account.id} className={platformRowClass}>
                  <td className={platformCellClass}>
                    <PlatformAccountCell account={account} />
                  </td>
                  <td className={`${platformCellClass} whitespace-nowrap text-body ${panelStrongClass}`}>
                    {modules.length - off.length} de {modules.length}
                  </td>
                  <td
                    className={`${platformCellClass} text-body max-md:col-span-2 ${off.length > 0 ? panelStrongClass : panelMutedClass}`}
                  >
                    <span className="md:hidden">Apagados: </span>
                    {off.length > 0 ? off.map((mod) => mod.label).join(", ") : "Ninguno"}
                  </td>
                  <td className={`${platformActionsClass} text-right`}>
                    <AccountModulesButton
                      tenantId={account.id}
                      tradeName={account.tradeName}
                      modules={modules}
                    />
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
