import { AdminModuleHeader } from "@/components/admin/AdminModuleHeader";
import { ListFiltersBar } from "@/components/admin/ListFiltersBar";
import { NewSupportButton, SupportTicketList } from "@/components/admin/SupportTickets";
import { todayYmdInReportStore } from "@/lib/admin-report-range";
import { panelMutedClass } from "@/lib/panel-styles";
import { fetchPlatformAccounts, fetchSupportTickets } from "@/lib/platform-data";
import { requirePlatformOperator } from "@/lib/platform-operator-actions";

export const dynamic = "force-dynamic";

const FILTERS = [
  { value: "open", label: "Por resolver" },
  { value: "done", label: "Resueltos" },
  { value: "all", label: "Todos" },
];
const EMPTY: Record<string, string> = {
  open: "No hay soportes por resolver.",
  done: "Todavía no hay soportes resueltos.",
  all: "Todavía no hay soportes. Crea uno cuando un cliente te escriba.",
};

export default async function AdminSoportesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; estado?: string }>;
}) {
  const sp = await searchParams;
  const { service } = await requirePlatformOperator();
  const today = todayYmdInReportStore();
  const [platformAccounts, tickets] = await Promise.all([
    fetchPlatformAccounts(service),
    fetchSupportTickets(service),
  ]);
  const accounts = platformAccounts.map((account) => ({
    id: account.id,
    name: account.tradeName,
  }));
  const nameById = new Map(accounts.map((account) => [account.id, account.name]));
  const filter = FILTERS.some((option) => option.value === sp.estado) ? sp.estado! : "open";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const plain = (text: string) =>
    text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const rows = tickets
    .filter((ticket) => {
      if (filter === "open" && ticket.status === "done") return false;
      if (filter === "done" && ticket.status !== "done") return false;
      const text = `${ticket.title} ${nameById.get(ticket.tenantId)} ${ticket.contactName ?? ""}`;
      return !q || plain(text).includes(plain(q));
    })
    // Lo urgente primero; el resto queda del más nuevo al más viejo.
    .sort((a, b) =>
      filter === "open" ? Number(b.priority === "high") - Number(a.priority === "high") : 0,
    );

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <AdminModuleHeader
        title="Soportes"
        subtitle="Lo que piden las cuentas y cómo va"
        actions={<NewSupportButton accounts={accounts} />}
      />
      <ListFiltersBar
        initialQ={q}
        estado={filter}
        options={FILTERS}
        placeholder="Tema, negocio o persona"
      />
      <section className="mt-3">
        {rows.length === 0 ? (
          <p className={`py-16 text-center text-body ${panelMutedClass}`}>
            {q ? `No hay soportes que coincidan con «${q}».` : EMPTY[filter]}
          </p>
        ) : (
          <SupportTicketList tickets={rows} accounts={accounts} today={today} showAccount />
        )}
      </section>
    </div>
  );
}
