import { AdminModuleHeader } from "@/components/admin/AdminModuleHeader";
import { ListFiltersBar } from "@/components/admin/ListFiltersBar";
import { PlatformChargeList } from "@/components/admin/PlatformChargeList";
import { todayYmdInReportStore } from "@/lib/admin-report-range";
import { formatCop } from "@/lib/money";
import { panelMutedClass, panelStrongClass, panelWarnTextClass } from "@/lib/panel-styles";
import {
  ensurePlatformCharges,
  fetchPlatformAccounts,
  fetchPlatformCharges,
} from "@/lib/platform-data";
import { requirePlatformOperator } from "@/lib/platform-operator-actions";
import { billingEmailReady } from "@/lib/platform-reminders";

export const dynamic = "force-dynamic";

const FILTERS = [
  { value: "owed", label: "Por cobrar" },
  { value: "overdue", label: "Vencidos" },
  { value: "paid", label: "Pagados" },
  { value: "all", label: "Todos" },
];
const EMPTY: Record<string, string> = {
  owed: "Nadie te debe. Los cobros aparecen 5 días antes de su fecha.",
  overdue: "No hay pagos vencidos.",
  paid: "Todavía no hay pagos registrados.",
  all: "Todavía no hay cobros. Configura la mensualidad en cada cuenta.",
};

export default async function AdminPagosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; estado?: string }>;
}) {
  const sp = await searchParams;
  const { service } = await requirePlatformOperator();
  const today = todayYmdInReportStore();
  await ensurePlatformCharges(service, today);
  const [accounts, charges] = await Promise.all([
    fetchPlatformAccounts(service),
    fetchPlatformCharges(service, today),
  ]);

  const filter = FILTERS.some((option) => option.value === sp.estado) ? sp.estado! : "owed";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const plain = (text: string) =>
    text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const contactById = new Map(accounts.map((account) => [account.id, account.contact]));
  const owes = (status: string) => status === "overdue" || status === "pending";
  const rows = charges
    .filter((charge) => {
      if (filter === "owed" && !owes(charge.status)) return false;
      if (filter === "overdue" && charge.status !== "overdue") return false;
      if (filter === "paid" && charge.status !== "paid") return false;
      const contact = contactById.get(charge.tenantId);
      return !q || plain(`${contact?.tradeName} ${contact?.holderName}`).includes(plain(q));
    })
    // Lo que se debe, de lo más viejo a lo más nuevo.
    .sort((a, b) =>
      filter === "owed" || filter === "overdue" ? a.dueDate.localeCompare(b.dueDate) : 0,
    );
  const total = rows.reduce(
    (sum, charge) => (charge.status === "voided" ? sum : sum + charge.amountCents),
    0,
  );
  const without = accounts.filter(
    (account) => !account.plan && !account.sandbox && account.status !== "suspended",
  );

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <AdminModuleHeader title="Pagos" subtitle="Las mensualidades de soporte de cada cuenta" />
      <ListFiltersBar
        initialQ={q}
        estado={filter}
        options={FILTERS}
        placeholder="Negocio o titular"
      />
      {without.length > 0 ? (
        <p className={`mt-1 text-body ${panelMutedClass}`}>
          Sin mensualidad: {without.map((account) => account.tradeName).join(", ")}. Se
          configura dentro de cada cuenta.
        </p>
      ) : null}
      {billingEmailReady() ? null : (
        <p className={`text-body ${panelWarnTextClass}`}>
          Los avisos automáticos por correo todavía no están activos. Recordar por
          WhatsApp sí funciona.
        </p>
      )}
      <section className="mt-3">
        {rows.length === 0 ? (
          <p className={`py-16 text-center text-body ${panelMutedClass}`}>
            {q ? `No hay cobros que coincidan con «${q}».` : EMPTY[filter]}
          </p>
        ) : (
          <>
            <div className="mb-5">
              <p className={`text-body ${panelMutedClass}`}>
                {filter === "paid" ? "Recaudado" : filter === "all" ? "Total" : "Te deben"}
              </p>
              <p className={`mt-0.5 text-title font-medium tabular-nums ${panelStrongClass}`}>
                {formatCop(total)}
              </p>
            </div>
            <PlatformChargeList
              charges={rows}
              contacts={accounts.map((account) => account.contact)}
              today={today}
              showAccount
            />
          </>
        )}
      </section>
    </div>
  );
}
