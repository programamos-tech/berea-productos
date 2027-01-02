import {
  deleteSupplierInvoiceAttachmentAction,
  toggleSupplierLineDefectAction,
} from "@/app/actions/admin/suppliers";
import { AdminBackLink } from "@/components/admin/AdminBackLink";
import { DebtPanel } from "@/components/admin/DebtPanel";
import { SupplierAbonoCancelButton } from "@/components/admin/SupplierAbonoCancelButton";
import { SupplierAbonoForm } from "@/components/admin/SupplierAbonoForm";
import { SupplierAttachmentUpload } from "@/components/admin/SupplierAttachmentUpload";
import { SupplierCancelOrderButton } from "@/components/admin/SupplierCancelOrderButton";
import { SupplierOrderAddProducts } from "@/components/admin/SupplierOrderAddProducts";
import { SupplierReceiptStatus } from "@/components/admin/SupplierReceiptStatus";
import { SupplierReceiveButton } from "@/components/admin/SupplierReceiveButton";
import { formatCop } from "@/lib/money";
import {
  panelErrorTextClass,
  panelLinkClass,
  panelMutedClass,
  panelPrimaryBtnClass,
  panelRowClass,
  panelStrongClass,
  panelThClass,
} from "@/lib/panel-styles";
import { storagePublicObjectUrl } from "@/lib/storage-public-url";
import { supplierInvoiceUiStatus } from "@/lib/supplier-invoices";

export type SupplierOrderLine = {
  id: string;
  productId: string | null;
  name: string;
  reference: string | null;
  quantity: number;
  receivedQuantity: number;
  unitPriceCents: number;
  grossCents: number;
  isDefective: boolean;
};

export type SupplierOrderPayment = {
  id: string;
  amountCents: number;
  methodLabel: string;
  paidAt: string | null;
  notes: string | null;
  isCancelled: boolean;
  cancellationReason: string | null;
};

export type SupplierOrderAttachment = {
  id: string;
  fileName: string;
  storagePath: string;
};

const MAX_ATTACHMENTS = 5;
const tdClass = "py-3.5 pr-5 align-top text-body";
const numClass = "whitespace-nowrap text-right tabular-nums";

function receivedLabel(line: SupplierOrderLine): string | null {
  if (line.receivedQuantity <= 0) return null;
  return line.receivedQuantity >= line.quantity
    ? "Llegó completo"
    : `Llegaron ${line.receivedQuantity} de ${line.quantity}`;
}

export function SupplierOrderInvoiceView({
  supplierId,
  supplierName,
  supplierDocument,
  supplierPhone,
  supplierAddress,
  invoiceId,
  folio,
  issueLabel,
  notes,
  cancelled,
  totalCents,
  receiptStatus,
  lines,
  payments,
  attachments,
  errorMessage,
  preview = false,
}: {
  supplierId: string;
  supplierName: string;
  supplierDocument: string | null;
  supplierPhone: string | null;
  supplierAddress: string | null;
  invoiceId: string;
  folio: string;
  /** «3 de diciembre». */
  issueLabel: string;
  notes: string | null;
  cancelled: boolean;
  totalCents: number;
  receiptStatus: string;
  lines: SupplierOrderLine[];
  payments: SupplierOrderPayment[];
  attachments: SupplierOrderAttachment[];
  errorMessage: string | null;
  /** Misma pantalla, sin guardar cambios. */
  preview?: boolean;
}) {
  const canEdit = !preview && !cancelled;
  const paidCents = payments.reduce((sum, p) => (p.isCancelled ? sum : sum + p.amountCents), 0);
  const pendingCents = cancelled ? 0 : Math.max(0, totalCents - paidCents);
  const receivable = lines
    .filter((line) => line.receivedQuantity < line.quantity)
    .map((line) => ({
      id: line.id,
      name: line.name,
      remaining: line.quantity - line.receivedQuantity,
      isDefective: line.isDefective,
    }));
  const contact = [
    supplierDocument ? `NIT ${supplierDocument}` : null,
    supplierPhone,
    supplierAddress,
  ].filter(Boolean);

  const lineExtras = (line: SupplierOrderLine) => (
    <>
      {[line.reference?.trim(), receivedLabel(line)].some(Boolean) ? (
        <span className={`mt-0.5 block text-caption ${panelMutedClass}`}>
          {[line.reference?.trim(), receivedLabel(line)].filter(Boolean).join(" · ")}
        </span>
      ) : null}
      {canEdit ? (
        <form action={toggleSupplierLineDefectAction} className="flex items-center gap-2.5">
          <input type="hidden" name="invoice_id" value={invoiceId} />
          <input type="hidden" name="supplier_id" value={supplierId} />
          <input type="hidden" name="line_id" value={line.id} />
          <input type="hidden" name="is_defective" value={line.isDefective ? "0" : "1"} />
          {line.isDefective ? (
            <span className={`text-caption ${panelErrorTextClass}`}>Llegó malo</span>
          ) : null}
          <button
            type="submit"
            aria-label={`${line.isDefective ? "Quitar marca de malo a" : "Marcar como malo"} ${line.name}`}
            className={`min-h-9 text-caption underline-offset-2 hover:underline ${panelMutedClass}`}
          >
            {line.isDefective ? "Quitar marca" : "Marcar como malo"}
          </button>
        </form>
      ) : line.isDefective ? (
        <span className={`mt-0.5 block text-caption ${panelErrorTextClass}`}>Llegó malo</span>
      ) : null}
    </>
  );

  return (
    <div className="w-full min-w-0">
      <AdminBackLink
        href={preview ? "/admin/modulos/proveedores" : `/admin/proveedores/${supplierId}`}
      >
        {preview ? "Proveedores" : supplierName}
      </AdminBackLink>
      <header className="mb-5">
        <h1 className={`text-title font-medium ${panelStrongClass}`}>
          Orden del {issueLabel}
        </h1>
        <p className={`mt-1 break-words text-body ${panelMutedClass}`}>
          {[folio, preview ? supplierName : null, ...contact].filter(Boolean).join(" · ")}
        </p>
        {notes ? (
          <p className={`mt-1 max-w-2xl break-words text-body ${panelMutedClass}`}>{notes}</p>
        ) : null}
        {errorMessage ? (
          <p role="alert" className={`mt-3 text-body ${panelErrorTextClass}`}>
            {errorMessage}
          </p>
        ) : null}
      </header>

      <div
        className={`grid pt-6 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start lg:gap-10 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-14 ${panelRowClass}`}
      >
        <section className="min-w-0 pb-8" aria-label="Productos">
          {lines.length === 0 ? (
            <p className={`py-10 text-center text-body ${panelMutedClass}`}>
              Esta orden todavía no tiene productos.
            </p>
          ) : (
            <>
              <ul role="list" className="sm:hidden">
                {lines.map((line) => (
                  <li key={line.id} className={`py-3.5 first:border-t-0 first:pt-0 ${panelRowClass}`}>
                    <div className="flex items-start justify-between gap-3">
                      <span className={`min-w-0 break-words text-body font-medium ${panelStrongClass}`}>
                        {line.name}
                      </span>
                      <span className={`shrink-0 text-body font-medium tabular-nums ${panelStrongClass}`}>
                        {formatCop(line.grossCents)}
                      </span>
                    </div>
                    <span className={`mt-0.5 block text-caption tabular-nums ${panelMutedClass}`}>
                      {line.quantity} × {formatCop(line.unitPriceCents)} sin IVA
                    </span>
                    {lineExtras(line)}
                  </li>
                ))}
              </ul>
              <table className="hidden w-full text-left sm:table">
                <thead>
                  <tr>
                    <th scope="col" className={`${panelThClass} w-[48%]`}>
                      Producto
                    </th>
                    <th scope="col" className={`${panelThClass} text-right`}>
                      Unidades
                    </th>
                    <th scope="col" className={`${panelThClass} text-right`}>
                      Costo sin IVA
                    </th>
                    <th scope="col" className={`${panelThClass} !pr-0 text-right`}>
                      Total con IVA
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((line) => (
                    <tr key={line.id} className={panelRowClass}>
                      <td className={tdClass}>
                        <span className={`block break-words font-medium ${panelStrongClass}`}>
                          {line.name}
                        </span>
                        {lineExtras(line)}
                      </td>
                      <td className={`${tdClass} ${numClass} ${panelStrongClass}`}>
                        {line.quantity}
                      </td>
                      <td className={`${tdClass} ${numClass} ${panelMutedClass}`}>
                        {formatCop(line.unitPriceCents)}
                      </td>
                      <td
                        className={`${tdClass} !pr-0 font-medium ${numClass} ${panelStrongClass}`}
                      >
                        {formatCop(line.grossCents)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
          {canEdit ? (
            <SupplierOrderAddProducts
              key={lines.length}
              invoiceId={invoiceId}
              supplierId={supplierId}
            />
          ) : null}
        </section>

        <aside
          className={`min-w-0 pb-8 pt-6 lg:sticky lg:top-24 lg:border-t-0 lg:pt-0 ${panelRowClass}`}
        >
          <p className={`text-body ${panelMutedClass}`}>Total de la orden</p>
          <p
            className={`mt-1 text-title font-medium tabular-nums ${
              cancelled ? `line-through ${panelMutedClass}` : panelStrongClass
            }`}
          >
            {formatCop(totalCents)}
          </p>
          <div className="mt-4 flex items-baseline justify-between gap-3 text-body">
            <span className={panelMutedClass}>Mercancía</span>
            <span className={panelStrongClass}>
              <SupplierReceiptStatus status={receiptStatus} cancelled={cancelled} />
            </span>
          </div>
          {preview ? (
            <span
              className={`${panelPrimaryBtnClass} mt-4 h-11 w-full cursor-default opacity-80 hover:bg-[var(--admin-coral)]`}
            >
              Recibir productos
            </span>
          ) : canEdit && receivable.length > 0 ? (
            <div className="mt-4">
              <SupplierReceiveButton
                invoiceId={invoiceId}
                supplierId={supplierId}
                lines={receivable}
                received={receiptStatus === "received"}
              />
            </div>
          ) : null}

          <div className={`mt-6 pt-5 ${panelRowClass}`}>
            <h2 className={`text-body font-medium ${panelStrongClass}`}>Comprobantes</h2>
            {attachments.length === 0 ? (
              <p className={`mt-1 text-body ${panelMutedClass}`}>
                {canEdit ? "La factura o el recibo del proveedor." : "No hay comprobantes."}
              </p>
            ) : (
              <ul className="mt-1">
                {attachments.map((file, index) => {
                  const url = storagePublicObjectUrl(file.storagePath);
                  const label = file.fileName.trim() || `Archivo ${index + 1}`;
                  return (
                    <li key={file.id} className="flex min-h-11 items-center justify-between gap-3">
                      {url ? (
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`min-w-0 truncate text-body ${panelLinkClass}`}
                        >
                          {label}
                        </a>
                      ) : (
                        <span className={`min-w-0 truncate text-body ${panelMutedClass}`}>
                          {label}
                        </span>
                      )}
                      {canEdit ? (
                        <form action={deleteSupplierInvoiceAttachmentAction} className="shrink-0">
                          <input type="hidden" name="attachment_id" value={file.id} />
                          <input type="hidden" name="invoice_id" value={invoiceId} />
                          <input type="hidden" name="supplier_id" value={supplierId} />
                          <input type="hidden" name="storage_path" value={file.storagePath} />
                          <button
                            type="submit"
                            aria-label={`Quitar ${label}`}
                            className={`min-h-11 text-body transition-colors hover:text-[var(--admin-loss)] dark:hover:text-[var(--admin-loss-dark)] ${panelMutedClass}`}
                          >
                            Quitar
                          </button>
                        </form>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
            {canEdit && attachments.length < MAX_ATTACHMENTS ? (
              <SupplierAttachmentUpload
                key={attachments.length}
                invoiceId={invoiceId}
                supplierId={supplierId}
              />
            ) : null}
          </div>

          {canEdit ? (
            <div className="mt-3">
              <SupplierCancelOrderButton
                invoiceId={invoiceId}
                supplierId={supplierId}
                hasReceived={lines.some((line) => line.receivedQuantity > 0)}
              />
            </div>
          ) : null}
        </aside>
      </div>

      <DebtPanel
        owesLabel="Le debes"
        settledLabel="Orden a crédito"
        paidVerb="Abonaste"
        status={supplierInvoiceUiStatus(totalCents, paidCents, cancelled)}
        totalCents={totalCents}
        paidCents={paidCents}
        pendingCents={pendingCents}
        payments={payments}
        action={
          preview ? (
            <span
              className={`${panelPrimaryBtnClass} h-11 cursor-default opacity-80 hover:bg-[var(--admin-coral)]`}
            >
              Registrar abono
            </span>
          ) : canEdit ? (
            <SupplierAbonoForm
              invoiceId={invoiceId}
              supplierId={supplierId}
              supplierName={supplierName}
              pendingCents={pendingCents}
            />
          ) : null
        }
        paymentAction={
          canEdit
            ? (payment) => (
                <SupplierAbonoCancelButton
                  paymentId={payment.id}
                  invoiceId={invoiceId}
                  supplierId={supplierId}
                  amountCents={payment.amountCents}
                />
              )
            : undefined
        }
      />
    </div>
  );
}
