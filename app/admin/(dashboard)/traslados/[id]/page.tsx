import { AdminBackLink } from "@/components/admin/AdminBackLink";
import { notFound } from "next/navigation";
import { StockTransferDetail } from "@/components/admin/StockTransferDetail";
import { StockTransferStatus } from "@/components/admin/StockTransferStatus";
import { TransferRoute } from "@/components/admin/StockTransfersTable";
import { todayYmdInReportStore } from "@/lib/admin-report-range";
import {
  panelErrorTextClass,
  panelMutedClass,
  panelStrongClass,
} from "@/lib/panel-styles";
import {
  requireAccountModule,
  requireAdminAnyPermission,
} from "@/lib/require-admin-permission";
import {
  isStockTransferStatus,
  stockTransferCode,
  stockTransferErrorMessage,
  stockTransferWhen,
} from "@/lib/stock-transfers";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function personName(
  names: Map<string, string>,
  id: string | null | undefined,
): string {
  if (!id) return "Sin registro";
  return names.get(id) || "Sin nombre";
}

export default async function AdminTrasladoDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  await requireAccountModule("traslados");
  const perm = await requireAdminAnyPermission([
    "stock_transferir",
    "inventario_ver",
  ]);
  const { id } = await params;
  const sp = await searchParams;
  const supabase = await createSupabaseServerClient();
  const { data: transfer } = await supabase
    .from("stock_transfers")
    .select(
      "id,status,notes,cancel_notes,sent_at,received_at,cancelled_at,created_by,received_by,cancelled_by,from_branch_id,to_branch_id,from_branch_name,to_branch_name,stock_transfer_items(quantity,received_quantity,product_id,products(name,reference))",
    )
    .eq("id", id)
    .maybeSingle();
  if (!transfer || !isStockTransferStatus(transfer.status)) notFound();

  const personIds = [
    transfer.created_by,
    transfer.received_by,
    transfer.cancelled_by,
  ].filter((value): value is string => Boolean(value));
  const names = new Map<string, string>();
  if (personIds.length > 0) {
    const { data: people } = await supabase
      .from("profiles")
      .select("id,display_name")
      .in("id", personIds);
    for (const person of people ?? []) {
      const label = String(person.display_name ?? "").trim();
      if (label) names.set(String(person.id), label);
    }
  }

  const accessible = new Set(perm.branchContext.available.map((branch) => branch.id));
  const canReceive =
    transfer.status === "in_transit" && accessible.has(String(transfer.to_branch_id));
  const canCancel =
    transfer.status === "in_transit" &&
    (accessible.has(String(transfer.from_branch_id)) ||
      accessible.has(String(transfer.to_branch_id)));
  const items = Array.isArray(transfer.stock_transfer_items)
    ? transfer.stock_transfer_items
    : [];
  const errorMessage =
    sp.message?.trim() ||
    (sp.error ? stockTransferErrorMessage(sp.error) : null);
  const submissionId = crypto.randomUUID();
  const today = todayYmdInReportStore();
  const fromName = String(transfer.from_branch_name);
  const toName = String(transfer.to_branch_name);
  const moment = (iso: string) => {
    const when = stockTransferWhen(iso, today);
    return `${when.day}, ${when.time}`;
  };
  const facts: { label: string; value: string; detail?: string }[] = [
    {
      label: "Envió",
      value: personName(names, transfer.created_by),
      detail: moment(String(transfer.sent_at)),
    },
  ];
  if (transfer.received_at) {
    facts.push({
      label: "Recibió",
      value: personName(names, transfer.received_by),
      detail: moment(String(transfer.received_at)),
    });
  }
  if (transfer.cancelled_at) {
    facts.push({
      label: "Anuló",
      value: personName(names, transfer.cancelled_by),
      detail: moment(String(transfer.cancelled_at)),
    });
  }
  if (transfer.notes) facts.push({ label: "Nota", value: String(transfer.notes) });
  if (transfer.cancel_notes) {
    facts.push({ label: "Motivo", value: String(transfer.cancel_notes) });
  }

  return (
    <div className="w-full min-w-0">
      <AdminBackLink href="/admin/traslados">Traslados</AdminBackLink>
      <h1 className={`text-title font-medium ${panelStrongClass}`}>
        <TransferRoute from={fromName} to={toName} />
      </h1>
      <p
        className={`mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-body ${panelMutedClass}`}
      >
        <span className={panelStrongClass}>
          <StockTransferStatus status={transfer.status} />
        </span>
        {stockTransferCode(String(transfer.id), String(transfer.sent_at))}
      </p>

      {errorMessage ? (
        <p role="alert" className={`mt-4 text-body ${panelErrorTextClass}`}>
          {errorMessage}
        </p>
      ) : null}

      <StockTransferDetail
        // Al recibirse o anularse se descarta lo que se estaba contando.
        key={transfer.status}
        transferId={String(transfer.id)}
        submissionId={submissionId}
        status={transfer.status}
        lines={items.map((item) => {
          const product = Array.isArray(item.products) ? item.products[0] : item.products;
          return {
            productId: String(item.product_id),
            name: product?.name ? String(product.name) : "Producto",
            reference: product?.reference ? String(product.reference).trim() : "",
            sent: Math.max(0, Number(item.quantity) || 0),
            received: Math.max(0, Number(item.received_quantity) || 0),
          };
        })}
        fromName={fromName}
        toName={toName}
        canReceive={canReceive}
        canCancel={canCancel}
      >
        <dl className="space-y-4">
          {facts.map((fact) => (
            <div key={fact.label}>
              <dt className={`text-caption ${panelMutedClass}`}>{fact.label}</dt>
              <dd className={`mt-0.5 break-words text-body ${panelStrongClass}`}>
                {fact.value}
                {fact.detail ? (
                  <span className={`block text-caption ${panelMutedClass}`}>
                    {fact.detail}
                  </span>
                ) : null}
              </dd>
            </div>
          ))}
        </dl>
      </StockTransferDetail>
    </div>
  );
}
