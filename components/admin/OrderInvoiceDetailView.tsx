import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { AdminModuleHeader } from "@/components/admin/AdminModuleHeader";
import { StatusDot, type StatusDotTone } from "@/components/admin/StatusDot";
import {
  OrderInvoicePrintButton,
  OrderInvoiceStatusSelect,
} from "@/components/admin/OrderInvoiceHeaderControls";
import { OrderQuotationActions } from "@/components/admin/OrderQuotationActions";
import { OrderInvoiceFulfillmentSelect } from "@/components/admin/OrderInvoiceFulfillmentSelect";
import { StaticCopCents } from "@/components/admin/ReportsAnimatedFigures";
import { BereaLogo } from "@/components/brand/BereaLogo";
import {
  invoiceLegalName as envInvoiceLegalName,
  invoiceLogoPath as envInvoiceLogoPath,
  invoiceStoreAddress as envInvoiceStoreAddress,
  invoiceStoreCity as envInvoiceStoreCity,
  invoiceTaxNit as envInvoiceTaxNit,
  invoiceTradeName as envInvoiceTradeName,
  storeSupportEmail as envStoreSupportEmail,
  storeSupportHours as envStoreSupportHours,
  storeSupportPhone as envStoreSupportPhone,
  storeTaxRegime as envStoreTaxRegime,
} from "@/lib/brand";
import { isPosCardPayment } from "@/lib/pos-card-payment";
import { ventaPagoIcon } from "@/lib/venta-pago-icon";
import type { InvoiceLayout } from "@/lib/invoice-layout";
import { formatCop } from "@/lib/money";
import { isPosCreditSale } from "@/lib/order-credit";
import {
  quotationConvertErrorMessage,
  type QuotationStockNotice,
} from "@/lib/quotation-stock-notice";
import {
  panelErrorTextClass,
  panelLinkClass,
  panelMutedClass,
  panelRowClass,
  panelStrongClass,
  panelThClass,
  panelWarnTextClass,
} from "@/lib/panel-styles";
import { getPublicSiteUrl } from "@/lib/public-site-url";
import {
  formatStoreInvoiceDateNumeric,
  formatStoreInvoiceDateTime,
} from "@/lib/store-datetime-format";
import type { InvoiceBrandFields } from "@/lib/tenant-brand";
import {
  ventaFormaPagoLabel,
  ventaPagoRecibidoTone,
} from "@/lib/ventas-sales";

function stockNoticeLine(row: QuotationStockNotice): string {
  const covered = row.tookLocal + row.tookWarehouse;
  const short = Math.max(0, row.need - covered);
  const parts = [
    `pedía ${row.need}`,
    `había ${row.hadLocal} en local`,
    `y ${row.hadWarehouse} en bodega`,
  ];
  if (row.tookWarehouse > 0) {
    parts.push(`se descontó ${row.tookLocal} local y ${row.tookWarehouse} bodega`);
  } else {
    parts.push(`se descontó ${row.tookLocal}`);
  }
  if (short > 0) parts.push(`faltaron ${short} (stock quedó en 0)`);
  return `${row.name}: ${parts.join(", ")}.`;
}

const labelClass = `text-[15px] ${panelMutedClass}`;

type Line = {
  id: string;
  name: string;
  reference: string | null;
  quantity: number;
  unitPriceCents: number;
  lineDiscountPercent: number | null;
  lineDiscountAmountCents: number;
};

function lineDiscountColumn(line: Line): string | null {
  if (line.lineDiscountPercent != null && line.lineDiscountPercent > 0) {
    return `${line.lineDiscountPercent}%`;
  }
  if (line.lineDiscountAmountCents > 0) {
    return formatCop(line.lineDiscountAmountCents);
  }
  return null;
}

export type OrderInvoiceDetailViewProps = {
  orderId: string;
  invoiceRef: string;
  status: string;
  customerName: string;
  customerEmail: string;
  /** Perfil del cliente en admin, si existe (enlace al detalle). */
  customerId?: string | null;
  /** Quién registró la venta en mostrador (si hay log). */
  sellerName?: string | null;
  /** Cédula / documento del cliente (perfil), si existe. */
  customerDocumentId?: string | null;
  /** Teléfono: pedido o perfil del cliente. */
  customerPhone?: string | null;
  /** Dirección: envío del pedido o perfil del cliente. */
  customerAddress?: string | null;
  totalCents: number;
  createdAt: string;
  wompiReference: string | null;
  shippingAddress: string | null;
  shippingCity: string | null;
  shippingNeighborhood?: string | null;
  shippingReference?: string | null;
  shippingPhone: string | null;
  /** Costo de envío cobrado (0 = gratis o no aplica). */
  shippingCents?: number;
  /** Motivo registrado al anular desde el panel. */
  cancellationReason: string | null;
  lines: Line[];
  transferProofAttachments?: {
    signedUrl: string;
    createdAt: string;
    filename: string | null;
  }[];
  checkoutPaymentMethod?: string | null;
  /** Parte en efectivo de un pago mixto de mostrador. */
  mixedCashCents?: number | null;
  /** Parte en transferencia de un pago mixto de mostrador. */
  mixedTransferCents?: number | null;
  fulfillmentStatus?: string | null;
  /** Enlace al listado Ventas (p. ej. misma página y filtros). */
  ventasListHref?: string;
  /** Texto del listado en el breadcrumb. */
  listLabel?: string;
  /** Bloque extra (crédito: saldo, abonos). */
  creditExtras?: React.ReactNode;
  /** En Créditos la deuda va antes que los productos. */
  creditFirst?: boolean;
  /** Saldo pendiente de factura a crédito (para Estado del pago). */
  creditPendingCents?: number | null;
  /** Marca de tirilla/factura (tenant brand → env fallback). */
  invoiceBrand?: InvoiceBrandFields;
  convertError?: string | null;
  justInvoiced?: boolean;
  stockNotices?: QuotationStockNotice[];
  /** Formato de factura: tira (default) u hoja carta. Las cotizaciones siempre van en hoja. */
  invoiceLayout?: InvoiceLayout;
  canUseCredit?: boolean;
};

/** Dato del cliente o de la entrega: nombre en gris y valor al lado. */
function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 text-[15px]">
      <dt className={panelMutedClass}>{label}</dt>
      <dd className={`min-w-0 break-words ${panelStrongClass}`}>{children}</dd>
    </div>
  );
}

function paymentTone(
  status: string,
  isCredit: boolean,
  pendingCents: number | null,
): StatusDotTone {
  if (status === "cancelled" || status === "failed") return "red";
  if (isCredit) return (pendingCents ?? 0) > 0 ? "amber" : "green";
  if (status === "paid") return "green";
  return status === "pending" ? "amber" : "gray";
}

function formatInvoiceDate(iso: string): string {
  return formatStoreInvoiceDateTime(iso);
}

function formatInvoiceDateShort(iso: string): string {
  return formatStoreInvoiceDateNumeric(iso);
}

export function OrderInvoiceDetailView(props: OrderInvoiceDetailViewProps) {
  const {
    orderId,
    invoiceRef,
    status,
    customerName,
    customerEmail,
    customerId = null,
    sellerName = null,
    customerDocumentId = null,
    customerPhone = null,
    customerAddress = null,
    totalCents,
    createdAt,
    wompiReference,
    shippingAddress,
    shippingCity,
    shippingNeighborhood,
    shippingReference,
    shippingPhone,
    shippingCents = 0,
    cancellationReason,
    lines,
    transferProofAttachments = [],
    checkoutPaymentMethod = null,
    mixedCashCents = null,
    mixedTransferCents = null,
    fulfillmentStatus = null,
    ventasListHref = "/admin/ventas",
    listLabel = "Ventas",
    creditExtras,
    creditFirst = false,
    creditPendingCents = null,
    invoiceBrand,
    convertError = null,
    justInvoiced = false,
    stockNotices = [],
    invoiceLayout = "ticket",
    canUseCredit = true,
  } = props;

  const invoiceTradeName =
    invoiceBrand?.invoiceTradeName ?? envInvoiceTradeName;
  const invoiceLegalName =
    invoiceBrand?.invoiceLegalName ?? envInvoiceLegalName;
  const invoiceTaxNit = invoiceBrand?.invoiceTaxNit ?? envInvoiceTaxNit;
  const storeTaxRegime = invoiceBrand?.storeTaxRegime ?? envStoreTaxRegime;
  const invoiceStoreAddress =
    invoiceBrand?.invoiceStoreAddress ?? envInvoiceStoreAddress;
  const invoiceStoreCity =
    invoiceBrand?.invoiceStoreCity ?? envInvoiceStoreCity;
  const invoiceLogoPath =
    invoiceBrand?.invoiceLogoSrc ??
    invoiceBrand?.invoiceLogoPath ??
    envInvoiceLogoPath;
  const storeSupportPhone =
    invoiceBrand?.storeSupportPhone ?? envStoreSupportPhone;
  const storeSupportEmail =
    invoiceBrand?.storeSupportEmail ?? envStoreSupportEmail;
  const storeSupportHours =
    invoiceBrand?.storeSupportHours ?? envStoreSupportHours;

  const isTransferWeb = checkoutPaymentMethod === "transfer";
  const isQuotation = status === "quotation";
  const isLetterLayout = isQuotation || invoiceLayout === "letter";
  const docNoun = isQuotation ? "Cotización" : "Factura";

  const pagoLabel = ventaFormaPagoLabel(wompiReference, {
    checkoutPaymentMethod: checkoutPaymentMethod ?? undefined,
  });
  const { Icon: PagoIcon } = ventaPagoIcon(wompiReference, {
    checkoutPaymentMethod,
  });
  const mixedCash = Math.floor(Number(mixedCashCents ?? NaN));
  const mixedTransfer = Math.floor(Number(mixedTransferCents ?? NaN));
  const mixedSplit =
    (wompiReference?.trim() ?? "") === "POS:mixed" &&
    Number.isFinite(mixedCash) &&
    Number.isFinite(mixedTransfer) &&
    mixedCash >= 0 &&
    mixedTransfer >= 0 &&
    mixedCash + mixedTransfer > 0
      ? [
          { label: "Efectivo", cents: mixedCash },
          {
            label: isPosCardPayment(wompiReference, checkoutPaymentMethod)
              ? "Datáfono"
              : "Transferencia",
            cents: mixedTransfer,
          },
        ]
      : null;
  const pagoRecibido = ventaPagoRecibidoTone(
    status,
    wompiReference,
    creditPendingCents ?? undefined,
  );

  const subtotalLines = lines.reduce(
    (s, l) => s + l.unitPriceCents * l.quantity,
    0,
  );
  const expectedTotal = subtotalLines + Math.max(0, shippingCents);
  const totalsMatch = expectedTotal === totalCents;
  const showShippingRow =
    shippingCents > 0 ||
    (Boolean(shippingCity?.trim()) && checkoutPaymentMethod === "transfer");

  const hasShipping =
    Boolean(shippingAddress?.trim()) || Boolean(shippingCity?.trim());
  const ubicacionLine = hasShipping
    ? [
        shippingCity,
        shippingAddress,
        shippingNeighborhood?.trim()
          ? `Barrio ${shippingNeighborhood.trim()}`
          : null,
        shippingReference?.trim()
          ? `Ref. ${shippingReference.trim()}`
          : null,
      ]
        .filter(Boolean)
        .join(" · ")
    : "Retiro en tienda";

  const printDocumentId = customerDocumentId?.trim() || null;
  const printPhone = (customerPhone ?? shippingPhone)?.trim() || null;
  const printAddress = customerAddress?.trim() || null;
  const showDirMeta =
    hasShipping &&
    Boolean(printAddress) &&
    printAddress!.toLowerCase() !== ubicacionLine.toLowerCase();
  const customerHref = customerId
    ? `/admin/customers/${customerId}`
    : null;
  const isPosSale = Boolean(wompiReference?.trim().startsWith("POS:"));
  const sellerLabel =
    sellerName?.trim() ||
    (isPosSale ? null : "En línea");
  const siteUrl = getPublicSiteUrl().replace(/^https?:\/\//, "");
  const contactEmail = storeSupportEmail;

  const hasDiscount = lines.some((l) => lineDiscountColumn(l) != null);
  const thRight = `${panelThClass} text-right`;

  const showTransferProofs =
    (status === "pending" || status === "paid") &&
    checkoutPaymentMethod === "transfer" &&
    transferProofAttachments.length > 0;

  const convertErrorMessage = quotationConvertErrorMessage(
    convertError ?? undefined,
  );

  const totalBlock = (
    <>
      <p className={labelClass}>{isQuotation ? "Total cotizado" : "Total"}</p>
      <p
        className={`mt-1 whitespace-nowrap font-medium leading-none tracking-[-0.02em] ${
          creditFirst
            ? "text-title"
            : totalCents >= 10_000_000
              ? "text-[42px]"
              : "text-[52px]"
        } ${
          status === "cancelled" ? `line-through ${panelMutedClass}` : panelStrongClass
        }`}
      >
        <StaticCopCents cents={totalCents} />
      </p>
      {showShippingRow ? (
        <p className={`mt-3 text-sm ${panelMutedClass}`}>
          Subtotal {formatCop(subtotalLines)}, envío
          {shippingCity?.trim() ? ` a ${shippingCity.trim()}` : ""}{" "}
          {shippingCents > 0 ? formatCop(shippingCents) : "gratis"}
        </p>
      ) : null}
    </>
  );

  return (
    <div
      className={
        isLetterLayout
          ? "quotation-letterhead-print flex w-full min-w-0 max-w-none flex-col gap-4 print:mx-auto print:max-w-none print:gap-0 print:bg-white print:px-0 print:py-0 print:text-zinc-900 dark:print:bg-white"
          : "invoice-ticket-print flex w-full min-w-0 max-w-none flex-col gap-4 print:mx-auto print:max-w-[72mm] print:gap-2 print:bg-white print:px-0 print:py-0 print:text-zinc-900 print:leading-snug dark:print:bg-white"
      }
    >
      <div className="print:hidden">
        <Link
          href={ventasListHref}
          className={`-ml-1 mb-2 inline-flex min-h-9 items-center gap-1 text-[15px] transition-colors hover:text-zinc-900 dark:hover:text-zinc-100 ${panelMutedClass}`}
        >
          <ChevronLeft className="size-4 shrink-0" strokeWidth={1.75} aria-hidden />
          {listLabel}
        </Link>
        <AdminModuleHeader
          title={`${docNoun} ${invoiceRef}`}
          subtitle={
            <span>
              {formatInvoiceDate(createdAt)}
              {sellerLabel ? ` · ${isPosSale ? `Vendió ${sellerLabel}` : sellerLabel}` : ""}
            </span>
          }
          actions={isQuotation ? undefined : <OrderInvoicePrintButton />}
        />
        {convertErrorMessage ? (
          <p role="alert" className={`mt-2 text-[15px] ${panelErrorTextClass}`}>
            {convertErrorMessage}
          </p>
        ) : null}
        {justInvoiced ? (
          <div role="status" className="mt-2 max-w-3xl text-[15px]">
            <p className={stockNotices.length > 0 ? panelWarnTextClass : panelStrongClass}>
              {stockNotices.length > 0
                ? "Cotización facturada. El stock de local no alcanzaba; se actualizó con lo que había (local y bodega)."
                : "Cotización facturada. Se descontó el stock y quedó como venta pagada."}
            </p>
            {stockNotices.length > 0 ? (
              <ul className={`mt-2 list-disc space-y-1 pl-5 ${panelMutedClass}`}>
                {stockNotices.map((row, i) => (
                  <li key={`${row.name}-${i}`}>{stockNoticeLine(row)}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
        {status === "cancelled" && cancellationReason?.trim() ? (
          <p className={`mt-2 max-w-3xl break-words text-[15px] ${panelStrongClass}`}>
            <span className={panelMutedClass}>Motivo de la anulación: </span>
            {cancellationReason.trim()}
          </p>
        ) : null}
      </div>

      {isLetterLayout ? (
        <div className="hidden print:block print:text-[10.5pt] print:leading-snug print:text-zinc-900">
          <div className="print:flex print:items-start print:justify-between print:gap-8 print:pb-2">
            <div className="print:min-w-0 print:flex-1">
              <p className="print:text-[16pt] print:font-semibold print:leading-tight print:tracking-tight print:text-black">
                {invoiceLegalName}
              </p>
              <p className="print:mt-1 print:text-[9pt] print:text-zinc-600">
                {[
                  invoiceTradeName.trim() &&
                  !invoiceLegalName
                    .toLowerCase()
                    .includes(invoiceTradeName.trim().toLowerCase())
                    ? invoiceTradeName
                    : null,
                  `NIT ${invoiceTaxNit}`,
                  storeTaxRegime,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              <p className="print:mt-1 print:text-[8.5pt] print:text-zinc-500">
                {storeSupportPhone} · {contactEmail} · {siteUrl}
              </p>
              {(invoiceStoreAddress || invoiceStoreCity || storeSupportHours) && (
                <p className="print:mt-0.5 print:text-[8.5pt] print:text-zinc-500">
                  {[
                    [invoiceStoreAddress, invoiceStoreCity]
                      .filter(Boolean)
                      .join(" · "),
                    storeSupportHours,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
            </div>
            <div className="print:flex print:h-[16mm] print:w-[42mm] print:shrink-0 print:items-start print:justify-end">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={invoiceLogoPath}
                alt={invoiceTradeName}
                className="print:max-h-[16mm] print:w-auto print:max-w-[42mm] print:object-contain"
              />
            </div>
          </div>

          <div className="print:mt-6 print:flex print:items-end print:justify-between print:gap-4">
            <div>
              <p className="print:text-[8pt] print:font-semibold print:uppercase print:tracking-[0.14em] print:text-zinc-500">
                {docNoun}
              </p>
              <p className="print:mt-1 print:text-[20pt] print:font-semibold print:leading-none print:tracking-tight print:text-black">
                #{invoiceRef}
              </p>
            </div>
            <p className="print:text-right print:text-[10pt] print:tabular-nums print:text-zinc-600">
              {formatInvoiceDateShort(createdAt)}
            </p>
          </div>

          <div className="print:mt-6 print:py-1">
            <p className="print:text-[8pt] print:font-bold print:uppercase print:tracking-[0.12em] print:text-zinc-500">
              Cliente
            </p>
            <p className="print:mt-0.5 print:text-[11pt] print:font-semibold print:text-zinc-950">
              {customerName}
            </p>
            <div className="print:mt-1 print:space-y-0.5 print:text-[9.5pt] print:text-zinc-700">
              {printDocumentId ? <p>Documento: {printDocumentId}</p> : null}
              {printPhone ? <p>Teléfono: {printPhone}</p> : null}
              {customerEmail && !customerEmail.includes("@local.invalid") ? (
                <p>Correo: {customerEmail}</p>
              ) : null}
              {printAddress ? <p>Dirección: {printAddress}</p> : null}
            </div>
          </div>
        </div>
      ) : (
        <div className="hidden print:block print:text-[10px] print:leading-snug print:text-black">
          <div className="print:flex print:flex-col print:items-center print:pb-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={invoiceLogoPath}
              alt={invoiceTradeName}
              className="print:mb-2 print:h-11 print:w-auto print:max-w-[58mm] print:object-contain"
            />
            <p className="print:text-center print:text-[12px] print:font-bold print:leading-tight">
              {invoiceLegalName}
            </p>
            <p className="print:mt-0.5 print:text-center print:text-[10px] print:font-semibold">
              NIT: {invoiceTaxNit} — {storeTaxRegime}
            </p>
            {invoiceStoreAddress ? (
              <p className="print:mt-1 print:text-center print:text-[10px]">
                {invoiceStoreAddress}
              </p>
            ) : null}
            {invoiceStoreCity ? (
              <p className="print:text-center print:text-[10px] print:font-semibold">
                {invoiceStoreCity}
              </p>
            ) : null}
            <p className="print:mt-1 print:text-center print:text-[10px] print:font-semibold">
              TEL: {storeSupportPhone}
            </p>
            <p className="print:mt-2 print:text-center print:text-[10px] print:font-bold">
              {docNoun} #{invoiceRef}
            </p>
            <p className="print:text-center print:text-[10px] print:tabular-nums">
              {formatInvoiceDateShort(createdAt)}
            </p>
          </div>

          <div className="print:my-2 print:border-t print:border-dashed print:border-black" />

          <div className="print:space-y-1 print:px-0.5">
            <p>
              <span className="font-bold">Cliente:</span> {customerName}
            </p>
            {printDocumentId ? (
              <p>
                <span className="font-bold">Cédula:</span> {printDocumentId}
              </p>
            ) : null}
            {printPhone ? (
              <p>
                <span className="font-bold">Teléfono:</span> {printPhone}
              </p>
            ) : null}
            {printAddress ? (
              <p className="print:break-words">
                <span className="font-bold">Dirección:</span> {printAddress}
              </p>
            ) : null}
          </div>
        </div>
      )}

      {creditExtras && creditFirst ? (
        <div className="mb-6 mt-2 print:hidden">{creditExtras}</div>
      ) : null}

      {/* Pantalla (la impresión va en los bloques hidden print:block). */}
      <div className="print:hidden xl:grid xl:grid-cols-[minmax(0,1fr)_21rem] xl:items-start xl:gap-x-14">
        <div className="min-w-0">
          <div className="mb-7 mt-2 xl:hidden">{totalBlock}</div>

          <section aria-label="Productos">
            {lines.length === 0 ? (
              <p className={`py-10 text-center text-[15px] ${panelRowClass} ${panelMutedClass}`}>
                No hay productos en este pedido.
              </p>
            ) : (
              <>
                <ul role="list" className="sm:hidden">
                  {lines.map((line) => {
                    const ref = line.reference?.trim();
                    const disc = lineDiscountColumn(line);
                    return (
                      <li
                        key={line.id}
                        className={`flex items-start justify-between gap-4 py-3.5 text-[15px] ${panelRowClass}`}
                      >
                        <div className="min-w-0">
                          <p className={`break-words ${panelStrongClass}`}>{line.name}</p>
                          <p className={`mt-0.5 text-sm ${panelMutedClass}`}>
                            {line.quantity} × {formatCop(line.unitPriceCents)}
                            {ref ? ` · Ref. ${ref}` : ""}
                            {disc ? ` · Descuento ${disc}` : ""}
                          </p>
                        </div>
                        <p className={`shrink-0 font-medium ${panelStrongClass}`}>
                          {formatCop(line.unitPriceCents * line.quantity)}
                        </p>
                      </li>
                    );
                  })}
                </ul>
                <div className="overflow-x-auto max-sm:hidden">
                  <table className="w-full text-left text-[15px]">
                    <thead>
                      <tr>
                        <th className={panelThClass}>Producto</th>
                        <th className={thRight}>Cantidad</th>
                        <th className={thRight}>Precio</th>
                        {hasDiscount ? <th className={thRight}>Descuento</th> : null}
                        <th className={`${thRight} !pr-0`}>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lines.map((line) => {
                        const ref = line.reference?.trim();
                        return (
                          <tr key={line.id} className={panelRowClass}>
                            <td className={`py-3.5 pr-4 ${panelStrongClass}`}>
                              {line.name}
                              {ref ? (
                                <span className={`mt-0.5 block text-sm ${panelMutedClass}`}>
                                  Ref. {ref}
                                </span>
                              ) : null}
                            </td>
                            <td className={`py-3.5 pr-4 text-right ${panelStrongClass}`}>
                              {line.quantity}
                            </td>
                            <td
                              className={`whitespace-nowrap py-3.5 pr-4 text-right ${panelMutedClass}`}
                            >
                              {formatCop(line.unitPriceCents)}
                            </td>
                            {hasDiscount ? (
                              <td
                                className={`whitespace-nowrap py-3.5 pr-4 text-right ${panelMutedClass}`}
                              >
                                {lineDiscountColumn(line) ?? "—"}
                              </td>
                            ) : null}
                            <td
                              className={`whitespace-nowrap py-3.5 text-right font-medium ${panelStrongClass}`}
                            >
                              {formatCop(line.unitPriceCents * line.quantity)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>

          <section
            className={`grid gap-x-10 gap-y-2.5 py-6 lg:grid-cols-2 ${panelRowClass}`}
            aria-label="Cliente y entrega"
          >
            <dl className="space-y-2.5">
              <DetailRow label="Cliente">
                {customerHref ? (
                  <Link href={customerHref} className={panelLinkClass}>
                    {customerName}
                  </Link>
                ) : (
                  customerName
                )}
              </DetailRow>
              {printDocumentId ? (
                <DetailRow label="Cédula">{printDocumentId}</DetailRow>
              ) : null}
              {printPhone ? <DetailRow label="Teléfono">{printPhone}</DetailRow> : null}
            </dl>
            <dl className="space-y-2.5">
              <DetailRow label="Entrega">{ubicacionLine}</DetailRow>
              {showDirMeta ? (
                <DetailRow label="Dirección">{printAddress}</DetailRow>
              ) : null}
            </dl>
          </section>
        </div>

        <aside
          className="min-w-0 space-y-6 max-xl:border-t max-xl:border-zinc-200 max-xl:pt-6 max-xl:dark:border-zinc-800 xl:sticky xl:top-20"
        >
          <div className="max-xl:hidden">{totalBlock}</div>

          <div>
            <p className={labelClass}>{isQuotation ? "Pago" : "Método de pago"}</p>
            {isQuotation ? (
              <p className={`mt-1.5 text-base ${panelStrongClass}`}>Sin cobrar</p>
            ) : (
              <p
                className={`mt-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-base ${panelStrongClass}`}
              >
                <span className="inline-flex items-center gap-2">
                  <PagoIcon
                    className={`size-5 shrink-0 ${panelMutedClass}`}
                    strokeWidth={1.65}
                    aria-hidden
                  />
                  {pagoLabel}
                </span>
                {creditExtras ? null : (
                  <span className="text-[15px]">
                    <StatusDot
                      tone={paymentTone(
                        status,
                        isPosCreditSale(wompiReference),
                        creditPendingCents,
                      )}
                    >
                      {pagoRecibido.label}
                    </StatusDot>
                  </span>
                )}
              </p>
            )}
            {mixedSplit ? (
              <ul className="mt-2 space-y-1.5">
                {mixedSplit.map((part) => (
                  <li
                    key={part.label}
                    className="flex items-baseline justify-between gap-4 text-[15px]"
                  >
                    <span className={panelMutedClass}>{part.label}</span>
                    <span className={panelStrongClass}>
                      <StaticCopCents cents={part.cents} />
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          {isQuotation ? (
            <OrderQuotationActions
              orderId={orderId}
              invoiceRef={invoiceRef}
              customerEmail={customerEmail}
              customerName={customerName}
              totalCents={totalCents}
              canUseCredit={canUseCredit}
            />
          ) : null}

          <div>
            <p className={`mb-1.5 ${labelClass}`}>
              {isQuotation ? "Estado de la cotización" : "Estado de la factura"}
            </p>
            <OrderInvoiceStatusSelect
              orderId={orderId}
              invoiceRef={invoiceRef}
              currentStatus={status}
            />
          </div>
          {isTransferWeb && status !== "cancelled" ? (
            <div>
              <p className={`mb-1.5 ${labelClass}`}>Estado del envío</p>
              <OrderInvoiceFulfillmentSelect
                orderId={orderId}
                currentStatus={fulfillmentStatus}
              />
            </div>
          ) : null}

          {showTransferProofs ? (
            <div>
              <p className={labelClass}>Comprobantes</p>
              <ul className="mt-1.5 space-y-1.5">
                {transferProofAttachments.map((att, idx) => (
                  <li key={`${att.createdAt}-${idx}`}>
                    <a
                      href={att.signedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`block truncate text-[15px] ${panelLinkClass}`}
                    >
                      {att.filename?.trim() || `Archivo ${idx + 1}`}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </aside>
      </div>

      {creditExtras && !creditFirst ? (
        <div className="print:hidden">{creditExtras}</div>
      ) : null}

      {/* PRINT-ONLY: tablas + totales (pantalla ya tiene layout compacto arriba) */}
      <div className="hidden print:block">
        {lines.length === 0 ? null : (
          <>
            {isLetterLayout ? (
              <table className="ql-table w-full border-collapse text-[10pt] text-zinc-900">
                <thead>
                  <tr className="border-b border-zinc-300">
                    <th className="py-2 pr-2 text-left text-[8pt] font-bold uppercase tracking-[0.1em]">
                      Cant.
                    </th>
                    <th className="py-2 pr-2 text-left text-[8pt] font-bold uppercase tracking-[0.1em]">
                      Descripción
                    </th>
                    <th className="w-[22mm] py-2 pr-2 text-right text-[8pt] font-bold uppercase tracking-[0.1em]">
                      V. unit.
                    </th>
                    <th className="w-[26mm] py-2 text-right text-[8pt] font-bold uppercase tracking-[0.1em]">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((line) => {
                    const sub = line.unitPriceCents * line.quantity;
                    const ref = line.reference?.trim();
                    return (
                      <tr key={`print-${line.id}`} className="align-top">
                        <td className="border-b border-zinc-100 py-2 pr-2 tabular-nums font-semibold">
                          {line.quantity}
                        </td>
                        <td className="border-b border-zinc-100 py-2 pr-2">
                          <span className="block break-words font-medium leading-snug">
                            {line.name}
                          </span>
                          {ref ? (
                            <span className="mt-0.5 block font-mono text-[8pt] text-zinc-500">
                              Ref. {ref}
                            </span>
                          ) : null}
                        </td>
                        <td className="border-b border-zinc-100 py-2 pr-2 text-right tabular-nums">
                          {formatCop(line.unitPriceCents)}
                        </td>
                        <td className="border-b border-zinc-100 py-2 text-right tabular-nums font-semibold">
                          {formatCop(sub)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <table className="w-full border-collapse text-[10px] text-black">
                <thead>
                  <tr className="border-b-2 border-black">
                    <th className="w-8 py-1 text-left font-bold">Cant.</th>
                    <th className="py-1 text-left font-bold">Artículo</th>
                    <th className="w-[4.5rem] py-1 text-right font-bold">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((line) => {
                    const sub = line.unitPriceCents * line.quantity;
                    const ref = line.reference?.trim();
                    return (
                      <tr
                        key={`print-${line.id}`}
                        className="border-b border-dashed border-zinc-500 align-top"
                      >
                        <td className="py-1.5 tabular-nums font-semibold">
                          {line.quantity}
                        </td>
                        <td className="py-1.5 pr-1">
                          <span className="block break-words font-medium leading-snug">
                            {line.name}
                          </span>
                          {ref ? (
                            <span className="block font-mono text-[9px] text-zinc-800">
                              Ref. {ref}
                            </span>
                          ) : null}
                        </td>
                        <td className="py-1.5 text-right tabular-nums font-bold">
                          {formatCop(sub)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}

            <div className="mt-4 flex justify-end print:break-inside-avoid">
              <div
                className={
                  isLetterLayout
                    ? "w-full max-w-[70mm] border-t border-zinc-200 pt-3"
                    : "w-full max-w-none"
                }
              >
                {totalsMatch && !showShippingRow ? (
                  <div
                    className={
                      isLetterLayout
                        ? "flex justify-between gap-4 text-[11pt]"
                        : "flex justify-between gap-4 border-t-2 border-black pt-2"
                    }
                  >
                    <span
                      className={
                        isLetterLayout
                          ? "font-semibold uppercase tracking-[0.12em] text-[8pt] text-zinc-500"
                          : "font-bold text-[12px] text-black"
                      }
                    >
                      TOTAL
                    </span>
                    <span
                      className={
                        isLetterLayout
                          ? "text-[13pt] font-bold tabular-nums text-zinc-950"
                          : "text-[13px] font-bold tabular-nums text-black"
                      }
                    >
                      {formatCop(totalCents)}
                    </span>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between gap-4 text-[11px]">
                      <span className="font-semibold text-black">
                        Subtotal productos
                      </span>
                      <span className="font-bold tabular-nums text-black">
                        {formatCop(subtotalLines)}
                      </span>
                    </div>
                    {showShippingRow ? (
                      <div className="mt-2 flex justify-between gap-4 text-[11px]">
                        <span className="font-semibold text-black">
                          Envío
                          {shippingCity?.trim()
                            ? ` · ${shippingCity.trim()}`
                            : ""}
                        </span>
                        <span className="font-bold tabular-nums text-black">
                          {shippingCents > 0 ? formatCop(shippingCents) : "Gratis"}
                        </span>
                      </div>
                    ) : null}
                    <div className="mt-3 flex justify-between gap-4 border-t-2 border-black pt-3">
                      <span className="font-bold text-[11px] text-black">
                        {isQuotation ? "Total cotizado" : "Total a pagar"}
                      </span>
                      <span className="text-base font-bold tabular-nums text-black">
                        {formatCop(totalCents)}
                      </span>
                    </div>
                  </>
                )}
                {mixedSplit ? (
                  <div
                    className={
                      isLetterLayout
                        ? "mt-3 space-y-1 border-t border-zinc-200 pt-3 text-[10pt] text-zinc-700"
                        : "mt-2 space-y-0.5 border-t border-dashed border-black pt-2 text-[10px] text-black"
                    }
                  >
                    {mixedSplit.map((part) => (
                      <div key={part.label} className="flex justify-between gap-4">
                        <span>{part.label}</span>
                        <span className="tabular-nums font-semibold">
                          {formatCop(part.cents)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </>
        )}
      </div>

      {isLetterLayout ? (
        <>
        <div className="ql-footer hidden print:mt-8 print:block print:pb-[18mm] print:text-center print:text-[8.5pt] print:leading-relaxed print:text-zinc-500">
          <p>
            {isQuotation
              ? "Esta cotización está sujeta a disponibilidad de inventario, vigencia de precios y confirmación al momento de facturar. No constituye factura. IVA incluido."
              : "Documento de venta. IVA incluido. Gracias por su compra."}
          </p>
        </div>
        <div className="ql-powered hidden print:fixed print:bottom-[10mm] print:left-0 print:right-0 print:flex print:flex-col print:items-center print:gap-1">
          <span className="print:text-[6.5pt] print:font-medium print:uppercase print:tracking-[0.14em] print:text-zinc-400">
            Powered by
          </span>
          <BereaLogo accent className="h-[9pt] text-zinc-900" />
        </div>
        </>
      ) : (
        <div className="hidden print:mt-4 print:block print:text-black">
          <p className="border-t border-dashed border-zinc-600 pt-8 text-center text-[10px]">
            Firma cliente
          </p>
          <p className="mt-3 text-center text-[10px] font-semibold leading-snug">
            {lines.length} producto{lines.length === 1 ? "" : "s"} · IVA incluido
          </p>
          <p className="mt-1 text-center text-[11px] font-bold">
            ¡Gracias por su compra! · {invoiceTradeName}
          </p>
        </div>
      )}
    </div>
  );
}
