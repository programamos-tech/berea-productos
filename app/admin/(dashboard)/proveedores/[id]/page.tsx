import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminBackLink } from "@/components/admin/AdminBackLink";
import {
  SupplierOrdersTable,
  type SupplierOrderRow,
} from "@/components/admin/SupplierOrdersTable";
import { supplierOrderDayLabel } from "@/lib/supplier-invoices";
import { formatCop } from "@/lib/money";
import {
  panelErrorTextClass,
  panelMutedClass,
  panelPrimaryBtnClass,
  panelRowClass,
  panelSecondaryBtnClass,
  panelStrongClass,
} from "@/lib/panel-styles";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminProveedorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const [{ data: supplier }, invoicesRes] = await Promise.all([
    supabase
      .from("suppliers")
      .select("id,name,document_id,phone,email,address,notes")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("supplier_invoices")
      .select("id,folio,total_cents,issue_date,is_cancelled,receipt_status")
      .eq("supplier_id", id)
      .order("issue_date", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);
  if (!supplier) notFound();

  const invoices = invoicesRes.data ?? [];
  const paymentsRes =
    invoices.length > 0
      ? await supabase
          .from("supplier_invoice_payments")
          .select("invoice_id,amount_cents")
          .in("invoice_id", invoices.map((row) => String(row.id)))
          .eq("is_cancelled", false)
      : { data: [], error: null };
  const failed = Boolean(invoicesRes.error || paymentsRes.error);
  const paid = new Map<string, number>();
  for (const pay of paymentsRes.data ?? []) {
    const key = String(pay.invoice_id);
    paid.set(key, (paid.get(key) ?? 0) + Number(pay.amount_cents ?? 0));
  }

  const rows: SupplierOrderRow[] = invoices.map((inv) => {
    const totalCents = Number(inv.total_cents ?? 0);
    const paidCents = paid.get(String(inv.id)) ?? 0;
    const cancelled = Boolean(inv.is_cancelled);
    return {
      id: String(inv.id),
      folio: String(inv.folio ?? ""),
      day: supplierOrderDayLabel(inv.issue_date),
      totalCents,
      paidCents,
      pendingCents: cancelled ? 0 : Math.max(0, totalCents - paidCents),
      receiptStatus: String(inv.receipt_status ?? "sent"),
      cancelled,
    };
  });
  const pendingCents = rows.reduce((sum, row) => sum + row.pendingCents, 0);
  const name = String(supplier.name ?? "Proveedor");
  const details = [
    ["NIT", supplier.document_id],
    ["Teléfono", supplier.phone],
    ["Correo", supplier.email],
    ["Dirección", supplier.address],
    ["Notas", supplier.notes],
  ]
    .map(([label, value]) => [label, String(value ?? "").trim()])
    .filter(([, value]) => value);

  return (
    <div className="w-full min-w-0">
      <AdminBackLink href="/admin/proveedores">Proveedores</AdminBackLink>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <h1 className={`min-w-0 break-words text-title font-medium ${panelStrongClass}`}>
          {name}
        </h1>
        <div className="flex gap-2">
          <Link
            href={`/admin/proveedores/${id}/editar`}
            className={`${panelSecondaryBtnClass} px-4`}
          >
            Editar
          </Link>
          <Link
            href={`/admin/proveedores/nueva-orden?proveedor=${id}`}
            className={`${panelPrimaryBtnClass} h-11`}
          >
            Nueva orden
          </Link>
        </div>
      </div>

      <div
        className={`grid pt-6 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start lg:gap-10 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-14 ${panelRowClass}`}
      >
        <section className="order-2 min-w-0 lg:order-1" aria-label="Órdenes de compra">
          {failed ? (
            <p role="alert" className={`text-body ${panelErrorTextClass}`}>
              No se pudieron cargar las órdenes. Actualiza la página para intentarlo
              otra vez.
            </p>
          ) : rows.length === 0 ? (
            <p className={`py-12 text-center text-body ${panelMutedClass}`}>
              Todavía no le has comprado nada a {name}.
            </p>
          ) : (
            <SupplierOrdersTable supplierId={id} rows={rows} />
          )}
        </section>

        <aside className="order-1 min-w-0 pb-6 lg:order-2 lg:pb-0">
          {failed ? null : (
            <>
              <p className={`text-body ${panelMutedClass}`}>
                {pendingCents > 0 ? "Le debes" : "Deuda"}
              </p>
              <p
                className={`mt-1 text-title font-medium tabular-nums ${panelStrongClass}`}
              >
                {pendingCents > 0 ? formatCop(pendingCents) : "Al día"}
              </p>
            </>
          )}
          {details.length > 0 ? (
            <dl className={`mt-5 space-y-3 pt-5 ${panelRowClass}`}>
              {details.map(([label, value]) => (
                <div key={label}>
                  <dt className={`text-caption ${panelMutedClass}`}>{label}</dt>
                  <dd className={`whitespace-pre-line break-words text-body ${panelStrongClass}`}>
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
