import Link from "next/link";
import { AdminModuleHeader } from "@/components/admin/AdminModuleHeader";
import { ListFiltersBar } from "@/components/admin/ListFiltersBar";
import { SuppliersTable, type SupplierTableRow } from "@/components/admin/SuppliersTable";
import { loadAdminPermissions } from "@/lib/load-admin-permissions";
import { formatCop } from "@/lib/money";
import {
  panelErrorTextClass,
  panelMutedClass,
  panelPrimaryBtnClass,
  panelSecondaryBtnClass,
  panelStrongClass,
} from "@/lib/panel-styles";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const FILTERS = [
  { value: "all", label: "Todos" },
  { value: "balance", label: "Les debes" },
  { value: "empty", label: "Sin órdenes" },
];

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function first(v: string | string[] | undefined): string {
  if (typeof v === "string") return v;
  if (Array.isArray(v) && typeof v[0] === "string") return v[0];
  return "";
}

/** Sin tildes ni mayúsculas, para buscar. */
function plain(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

export default async function AdminProveedoresPage({ searchParams }: Props) {
  const sp = await searchParams;
  const estado = first(sp.estado);
  const filter = FILTERS.some((option) => option.value === estado) ? estado : "all";
  const qRaw = first(sp.q).trim();

  const [perm, supabase] = await Promise.all([
    loadAdminPermissions(),
    createSupabaseServerClient(),
  ]);

  const suppliersRes = await supabase
    .from("suppliers")
    .select("id,name,document_id,phone")
    .order("name", { ascending: true })
    .limit(500);
  const suppliers = suppliersRes.data ?? [];
  const invoicesRes =
    suppliers.length > 0
      ? await supabase
          .from("supplier_invoices")
          .select("id,supplier_id,total_cents")
          .in("supplier_id", suppliers.map((row) => String(row.id)))
          .eq("is_cancelled", false)
      : { data: [], error: null };
  const invoices = invoicesRes.data ?? [];
  const paymentsRes =
    invoices.length > 0
      ? await supabase
          .from("supplier_invoice_payments")
          .select("invoice_id,amount_cents")
          .in("invoice_id", invoices.map((row) => String(row.id)))
          .eq("is_cancelled", false)
      : { data: [], error: null };
  const failed = Boolean(suppliersRes.error || invoicesRes.error || paymentsRes.error);

  const paid = new Map<string, number>();
  for (const pay of paymentsRes.data ?? []) {
    const id = String(pay.invoice_id);
    paid.set(id, (paid.get(id) ?? 0) + Number(pay.amount_cents ?? 0));
  }
  const totals = new Map<string, { orders: number; pending: number }>();
  for (const inv of invoices) {
    const id = String(inv.supplier_id);
    const current = totals.get(id) ?? { orders: 0, pending: 0 };
    current.orders += 1;
    current.pending += Math.max(
      0,
      Number(inv.total_cents ?? 0) - (paid.get(String(inv.id)) ?? 0),
    );
    totals.set(id, current);
  }

  const q = plain(qRaw);
  const rows: SupplierTableRow[] = suppliers
    .map((supplier) => {
      const documentId = String(supplier.document_id ?? "").trim();
      const { orders, pending } = totals.get(String(supplier.id)) ?? { orders: 0, pending: 0 };
      return {
        id: String(supplier.id),
        name: String(supplier.name ?? "Proveedor"),
        contact: [
          documentId ? `NIT ${documentId}` : "",
          String(supplier.phone ?? "").trim(),
        ]
          .filter(Boolean)
          .join(" · "),
        orderCount: orders,
        pendingCents: pending,
      };
    })
    .filter((row) => {
      if (filter === "balance" && row.pendingCents <= 0) return false;
      if (filter === "empty" && row.orderCount > 0) return false;
      return !q || plain(`${row.name} ${row.contact}`).includes(q);
    });

  const owing = rows.filter((row) => row.pendingCents > 0);
  const owedCents = owing.reduce((sum, row) => sum + row.pendingCents, 0);
  const none = suppliers.length === 0 && !failed;

  return (
    <div className="flex w-full min-w-0 max-w-none flex-col gap-4">
      <AdminModuleHeader
        compactOnPhone
        icon="proveedores"
        title="Proveedores"
        branchName={perm?.branchContext?.active.name}
        subtitle="A quién le compras y cuánto le debes"
        actions={
          none ? null : (
            <>
              <Link href="/admin/proveedores/nuevo" className={`${panelSecondaryBtnClass} px-4`}>
                Nuevo proveedor
              </Link>
              <Link
                href="/admin/proveedores/nueva-orden"
                className={`${panelPrimaryBtnClass} h-11 max-sm:hidden`}
              >
                Nueva orden
              </Link>
            </>
          )
        }
      />

      {none ? (
        <div className="py-16 text-center">
          <p className={`text-body ${panelMutedClass}`}>
            Crea tu primer proveedor para registrar lo que le compras y lo que le debes.
          </p>
          <Link
            href="/admin/proveedores/nuevo"
            className={`${panelPrimaryBtnClass} mt-5 h-11`}
          >
            Nuevo proveedor
          </Link>
        </div>
      ) : (
        <>
          <ListFiltersBar
            initialQ={qRaw}
            estado={filter}
            options={FILTERS}
            placeholder="Nombre, NIT o teléfono"
          />
          <section className="mt-3">
            {failed ? (
              <p role="alert" className={`text-body ${panelErrorTextClass}`}>
                No se pudieron cargar los proveedores. Actualiza la página para
                intentarlo otra vez.
              </p>
            ) : rows.length === 0 ? (
              <p className={`py-16 text-center text-body ${panelMutedClass}`}>
                {qRaw
                  ? `No hay proveedores que coincidan con «${qRaw}».`
                  : filter === "balance"
                    ? "No le debes a ningún proveedor."
                    : "Todos tus proveedores tienen órdenes."}
              </p>
            ) : (
              <>
                {owedCents > 0 ? (
                  <div className="mb-7">
                    <p className={`text-body ${panelMutedClass}`}>Debes</p>
                    <p
                      className={`mt-0.5 text-title font-medium tabular-nums ${panelStrongClass}`}
                    >
                      {formatCop(owedCents)}
                    </p>
                    <p className={`mt-0.5 text-caption ${panelMutedClass}`}>
                      {owing.length === 1 ? "A 1 proveedor" : `A ${owing.length} proveedores`}
                    </p>
                  </div>
                ) : null}
                <SuppliersTable rows={rows} />
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}
