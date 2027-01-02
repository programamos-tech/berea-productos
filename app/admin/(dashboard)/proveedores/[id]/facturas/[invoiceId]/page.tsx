import { notFound } from "next/navigation";
import {
  SupplierOrderInvoiceView,
  type SupplierOrderLine,
  type SupplierOrderPayment,
} from "@/components/admin/SupplierOrderInvoiceView";
import {
  supplierLineGrossCents,
  supplierLineNetCents,
  supplierOrderDayLabel,
} from "@/lib/supplier-invoices";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  db: "No se pudo guardar. Inténtalo otra vez.",
  limite: "Caben máximo 5 comprobantes.",
  subida: "No se pudo subir el archivo. Inténtalo otra vez.",
  archivo: "No se pudo subir el archivo. Inténtalo otra vez.",
};

type Props = {
  params: Promise<{ id: string; invoiceId: string }>;
  searchParams: Promise<{ error?: string }>;
};

function productRef(raw: { reference?: string | null } | { reference?: string | null }[] | null): string | null {
  const row = Array.isArray(raw) ? raw[0] : raw;
  const ref = row?.reference?.trim() ?? "";
  return ref.length > 0 ? ref : null;
}

function methodLabel(raw: string): string {
  const v = raw.trim().toLowerCase();
  if (v === "transferencia" || v === "transfer") return "Transferencia";
  if (v === "efectivo" || v === "cash") return "Efectivo";
  if (v === "cheque") return "Cheque";
  return raw.trim() || "Otro";
}

export default async function AdminProveedorFacturaDetailPage({ params, searchParams }: Props) {
  const { id: supplierId, invoiceId } = await params;
  const sp = await searchParams;
  const supabase = await createSupabaseServerClient();

  const { data: supplier } = await supabase
    .from("suppliers")
    .select("id,name,phone,document_id,address")
    .eq("id", supplierId)
    .maybeSingle();
  const { data: inv } = await supabase
    .from("supplier_invoices")
    .select("*")
    .eq("id", invoiceId)
    .eq("supplier_id", supplierId)
    .maybeSingle();
  if (!supplier || !inv) notFound();

  const [{ data: pays }, { data: atts }, { data: lineRows }] = await Promise.all([
    supabase
      .from("supplier_invoice_payments")
      .select("*")
      .eq("invoice_id", invoiceId)
      .order("paid_at", { ascending: false }),
    supabase
      .from("supplier_invoice_attachments")
      .select("id,file_name,storage_path")
      .eq("invoice_id", invoiceId)
      .order("sort_order", { ascending: true }),
    supabase
      .from("supplier_invoice_lines")
      .select(
        "id,product_id,product_name_snapshot,quantity,unit_price_cents,vat_rate_bps,is_defective,received_quantity,products(reference)",
      )
      .eq("invoice_id", invoiceId)
      .order("sort_order", { ascending: true }),
  ]);

  const paymentsRaw = pays ?? [];

  const lines: SupplierOrderLine[] = (lineRows ?? []).map((row) => {
    const quantity = Number(row.quantity ?? 0);
    const unitPriceCents = Number(row.unit_price_cents ?? 0);
    const vatBps = Math.max(0, Math.min(10000, Math.floor(Number(row.vat_rate_bps ?? 0))));
    const net = supplierLineNetCents(quantity, unitPriceCents);
    return {
      id: String(row.id),
      productId: row.product_id ? String(row.product_id) : null,
      name: String(row.product_name_snapshot ?? "Producto"),
      reference: productRef(row.products as { reference?: string | null } | { reference?: string | null }[] | null),
      quantity,
      receivedQuantity: Math.max(0, Math.floor(Number(row.received_quantity ?? 0))),
      unitPriceCents,
      grossCents: supplierLineGrossCents(net, vatBps),
      isDefective: Boolean(row.is_defective),
    };
  });

  const payments: SupplierOrderPayment[] = paymentsRaw.map((pay) => {
    return {
      id: String(pay.id),
      amountCents: Number(pay.amount_cents ?? 0),
      methodLabel: methodLabel(String(pay.payment_method ?? "")),
      paidAt: typeof pay.paid_at === "string" ? pay.paid_at : null,
      notes: pay.notes ? String(pay.notes) : null,
      isCancelled: Boolean(pay.is_cancelled),
      cancellationReason: pay.cancellation_reason ? String(pay.cancellation_reason) : null,
    };
  });

  const errorMessage = sp.error ? (ERRORS[sp.error] ?? ERRORS.db) : null;

  return (
    <SupplierOrderInvoiceView
      supplierId={supplierId}
      supplierName={String(supplier.name ?? "Proveedor")}
      supplierDocument={supplier.document_id ? String(supplier.document_id) : null}
      supplierPhone={supplier.phone ? String(supplier.phone) : null}
      supplierAddress={supplier.address ? String(supplier.address) : null}
      invoiceId={invoiceId}
      folio={String(inv.folio ?? invoiceId.slice(0, 8))}
      issueLabel={supplierOrderDayLabel(inv.issue_date)}
      notes={inv.notes ? String(inv.notes) : null}
      cancelled={Boolean(inv.is_cancelled)}
      totalCents={Number(inv.total_cents ?? 0)}
      receiptStatus={typeof inv.receipt_status === "string" ? inv.receipt_status : "sent"}
      lines={lines}
      payments={payments}
      attachments={(atts ?? []).map((file) => ({
        id: String(file.id),
        fileName: String(file.file_name ?? ""),
        storagePath: String(file.storage_path ?? ""),
      }))}
      errorMessage={errorMessage}
    />
  );
}
