import { AdminModuleHeader } from "@/components/admin/AdminModuleHeader";
import { ListFiltersBar } from "@/components/admin/ListFiltersBar";
import { UserAccessSwitch } from "@/components/admin/OperatorAccountControls";
import {
  collaboratorJobRoleLabel,
  normalizeCollaboratorJobRole,
} from "@/lib/admin-permissions";
import { todayYmdInReportStore } from "@/lib/admin-report-range";
import { dayAndAge } from "@/lib/day-age";
import { panelMutedClass, panelStrongClass, panelThClass } from "@/lib/panel-styles";
import { fetchPlatformUsers } from "@/lib/platform-data";
import { requirePlatformOperator } from "@/lib/platform-operator-actions";
import {
  platformCellClass,
  platformRowClass,
  platformTableClass,
  platformTheadClass,
  searchable,
} from "@/lib/platform-table";

export const dynamic = "force-dynamic";

const FILTERS = [
  { value: "all", label: "Todos" },
  { value: "on", label: "Con acceso" },
  { value: "off", label: "Apagados" },
];

export default async function AdminPlataformaUsuariosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; estado?: string }>;
}) {
  const sp = await searchParams;
  const { service } = await requirePlatformOperator();
  const today = todayYmdInReportStore();
  const users = await fetchPlatformUsers(service);
  const filter = FILTERS.some((option) => option.value === sp.estado) ? sp.estado! : "all";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const rows = users.filter(
    (user) =>
      (filter === "all" || user.active === (filter === "on")) &&
      (!q || searchable(`${user.name} ${user.accountName} ${user.login}`).includes(searchable(q))),
  );

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <AdminModuleHeader
        title="Usuarios"
        subtitle="Las personas que entran a cada cuenta. Si apagas a alguien, ya no puede entrar."
      />
      <ListFiltersBar
        initialQ={q}
        estado={filter}
        options={FILTERS}
        placeholder="Persona o negocio"
      />
      <section className="mt-3">
        {rows.length === 0 ? (
          <p className={`py-16 text-center text-body ${panelMutedClass}`}>
            {q ? `No hay usuarios que coincidan con «${q}».` : "No hay usuarios en este estado."}
          </p>
        ) : (
          <table className={platformTableClass}>
            <thead className={platformTheadClass}>
              <tr>
                <th scope="col" className={`${panelThClass} w-[24%]`}>Cuenta</th>
                <th scope="col" className={`${panelThClass} w-[30%]`}>Persona</th>
                <th scope="col" className={panelThClass}>Rol</th>
                <th scope="col" className={panelThClass}>Último ingreso</th>
                <th scope="col" className={`${panelThClass} !pr-0 text-right`}>Acceso</th>
              </tr>
            </thead>
            <tbody className="max-md:block">
              {rows.map((user, index) => {
                const sameAsPrevious = rows[index - 1]?.tenantId === user.tenantId;
                return (
                  <tr key={user.id} className={platformRowClass}>
                    <td
                      className={`${platformCellClass} text-body max-md:order-2 max-md:text-caption max-md:font-normal ${
                        sameAsPrevious
                          ? panelMutedClass
                          : `font-medium ${panelStrongClass} max-md:text-zinc-500 max-md:dark:text-zinc-400`
                      }`}
                    >
                      {user.accountName}
                      <span className="md:hidden">
                        {" · "}
                        {collaboratorJobRoleLabel(normalizeCollaboratorJobRole(user.jobRole))}
                      </span>
                    </td>
                    <td className={`${platformCellClass} max-md:order-1`}>
                      <span
                        className={`block break-words text-body ${user.active ? panelStrongClass : panelMutedClass}`}
                      >
                        {user.name}
                      </span>
                      {user.login ? (
                        <span className={`block break-all text-caption ${panelMutedClass}`}>
                          {user.login}
                        </span>
                      ) : null}
                    </td>
                    <td className={`${platformCellClass} text-body max-md:hidden ${panelMutedClass}`}>
                      {collaboratorJobRoleLabel(normalizeCollaboratorJobRole(user.jobRole))}
                    </td>
                    <td
                      className={`${platformCellClass} whitespace-nowrap text-body max-md:hidden ${panelMutedClass}`}
                    >
                      {dayAndAge(user.lastSignInAt, today)?.ago ?? "Nunca"}
                    </td>
                    <td className="align-middle max-md:order-1 md:py-2">
                      <UserAccessSwitch
                        tenantId={user.tenantId}
                        profileId={user.id}
                        name={user.name}
                        active={user.active}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
