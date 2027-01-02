import Link from "next/link";
import { AdminModuleHeader } from "@/components/admin/AdminModuleHeader";
import { ListFiltersBar, ListRefreshButton } from "@/components/admin/ListFiltersBar";
import { CreditosTable } from "@/components/admin/CreditosTable";
import {
  fetchAdminCreditsList,
  parseCreditListFilter,
  type CreditListFilter,
} from "@/lib/admin-order-credits";
import { loadAdminPermissions } from "@/lib/load-admin-permissions";
import { formatCop } from "@/lib/money";
import {
  panelErrorTextClass,
  panelLinkClass,
  panelMutedClass,
  panelStrongClass,
} from "@/lib/panel-styles";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const EMPTY: Record<CreditListFilter, string> = {
  pending: "Nadie te debe.",
  paid: "Todavía no hay facturas a crédito pagadas.",
  cancelled: "No hay facturas a crédito anuladas.",
  all: "Todavía no has vendido a crédito.",
};

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function first(v: string | string[] | undefined): string {
  if (typeof v === "string") return v;
  if (Array.isArray(v) && typeof v[0] === "string") return v[0];
  return "";
}

export default async function AdminCreditosPage({ searchParams }: Props) {
  const sp = await searchParams;
  const filter = parseCreditListFilter(first(sp.estado));
  const qRaw = first(sp.q).trim();
  const customerId = first(sp.cliente).trim();
  const [perm, supabase] = await Promise.all([
    loadAdminPermissions(),
    createSupabaseServerClient(),
  ]);
  const { rows, error } = await fetchAdminCreditsList(supabase, {
    filter,
    q: qRaw,
    customerId: customerId || undefined,
  });

  const owing = rows.filter((row) => row.uiStatus === "pending");
  const owedCents = owing.reduce((sum, row) => sum + row.pendingCents, 0);

  return (
    <div className="flex w-full min-w-0 max-w-none flex-col gap-4">
      <AdminModuleHeader
        compactOnPhone
        icon="creditos"
        title="Créditos"
        branchName={perm?.branchContext?.active.name}
        subtitle="Lo que te deben y cada abono"
        actions={<ListRefreshButton />}
      />

      <ListFiltersBar
        initialQ={qRaw}
        estado={filter}
        placeholder="Cliente o factura"
        options={[
          { value: "pending", label: "Pendientes" },
          { value: "paid", label: "Pagadas" },
          { value: "cancelled", label: "Anuladas" },
          { value: "all", label: "Todas" },
        ]}
      />

      {customerId ? (
        <p className={`text-body ${panelMutedClass}`}>
          Solo las facturas de{" "}
          <span className={panelStrongClass}>
            {rows[0]?.customerName ?? "este cliente"}
          </span>{" "}
          ·{" "}
          <Link href="/admin/creditos" className={panelLinkClass}>
            Ver todas
          </Link>
        </p>
      ) : null}

      <section className="mt-3">
        {error ? (
          <p role="alert" className={`text-body ${panelErrorTextClass}`}>
            No se pudieron cargar los créditos. Actualiza la página para
            intentarlo otra vez.
          </p>
        ) : rows.length === 0 ? (
          <p className={`py-16 text-center text-body ${panelMutedClass}`}>
            {qRaw
              ? `No hay créditos que coincidan con «${qRaw}».`
              : EMPTY[filter]}
          </p>
        ) : (
          <>
            {owedCents > 0 ? (
              <div className="mb-7">
                <p className={`text-body ${panelMutedClass}`}>Te deben</p>
                <p
                  className={`mt-0.5 text-title font-medium tabular-nums ${panelStrongClass}`}
                >
                  {formatCop(owedCents)}
                </p>
                <p className={`mt-0.5 text-caption ${panelMutedClass}`}>
                  {owing.length === 1
                    ? "En 1 factura"
                    : `En ${owing.length} facturas`}
                </p>
              </div>
            ) : null}
            <CreditosTable rows={rows} showStatus={filter === "all"} />
          </>
        )}
      </section>
    </div>
  );
}
