"use client";

import type { PosElectronicMethod } from "@/lib/pos-card-payment";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ArrowLeftRight,
  Banknote,
  ChevronLeft,
  CreditCard,
  FileText,
  HandCoins,
  Layers,
  Minus,
  Plus,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react";
import { createPortal } from "react-dom";
import { createQuickStoreCustomer } from "@/app/actions/admin/store-customers";
import { AdminFormSubmitButton } from "@/components/admin/AdminFormSubmitButton";
import { AdminPortalRoot } from "@/components/admin/AdminPortalRoot";
import { createPosInvoiceAction } from "@/app/actions/admin/pos-invoice";
import { adminCreateFailedMessage } from "@/lib/admin-create-failed-messages";
import { AdminModuleHeader } from "@/components/admin/AdminModuleHeader";
import {
  panelErrorTextClass,
  panelInputClass as inputClass,
  panelLabelClass as labelClass,
  panelLinkClass,
  panelMutedClass,
  panelPrimaryBtnClass,
  panelRowClass,
  panelSecondaryBtnClass,
  panelStrongClass,
  panelWarnTextClass,
} from "@/lib/panel-styles";
import {
  formatCop,
  formatCopInputGrouping,
  parseCopChargedPesos,
  parseCopChargedPesosOrNull,
  parseCopInputDigitsToInt,
  sanitizeCopIntegerTyping,
} from "@/lib/money";
import { isDefaultPosCustomerName } from "@/lib/pos-default-customer";
import {
  parseStoreCustomerKind,
  unitGrossAfterWholesaleCents,
  unitPriceAfterWholesaleCents,
  wholesaleDiscountPercentFromRow,
} from "@/lib/customer-wholesale-pricing";
import {
  ADMIN_SEARCH_TIMEOUT_MS,
  abortSignalWithTimeout,
} from "@/lib/abort-signal-timeout";
import type { QuotationEditDraft } from "@/lib/load-quotation-edit-draft";
import {
  saleVatPercentLabel,
  unitPriceGrossCents,
  type PosPricePolicy,
} from "@/lib/product-vat-price";
import {
  computePosProductLineAmounts,
  POS_BELOW_COST_MESSAGE,
  POS_PRICE_NOT_ALLOWED_MESSAGE,
} from "@/lib/pos-line-price";

/** Opciones de pago, billetes y descuento: borde fino; la elegida, en morado suave. */
function optionClass(active: boolean): string {
  return [
    "inline-flex h-11 min-w-0 items-center justify-center rounded-lg border px-1.5 text-[15px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-coral)]/50",
    panelStrongClass,
    active
      ? "border-[var(--admin-coral)] bg-[#f6f3fe] dark:bg-[#7a4fe0]/20"
      : "border-zinc-300 bg-white hover:bg-zinc-50 dark:border-zinc-700 dark:bg-transparent dark:hover:bg-zinc-800",
  ].join(" ");
}

const resultsPanelClass =
  "absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-lg border border-zinc-300 bg-white py-1 shadow-lg shadow-zinc-900/5 dark:border-zinc-700 dark:bg-zinc-900 dark:shadow-black/30";
const resultBtnClass =
  "flex w-full flex-col items-start gap-0.5 px-4 py-2.5 text-left text-[15px] transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-zinc-800";
const resultNoteClass = `px-4 py-2.5 text-[15px] ${panelMutedClass}`;

const textBtnClass =
  "inline-flex min-h-11 items-center text-[15px] underline-offset-2 hover:underline";

const stepBtnClass =
  "inline-flex size-10 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-35 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100";

/** Cliente y entrega: nombre al lado en celular y encima en pantallas anchas. */
const topFieldClass =
  "grid min-w-0 grid-cols-[4rem_minmax(0,1fr)] gap-x-2 sm:block";
const topLabelClass = `text-[15px] max-sm:leading-[44px] sm:mb-1.5 sm:block ${panelMutedClass}`;

/** Columnas de los productos en pantallas anchas. */
const lineGridClass =
  "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 sm:grid-cols-[minmax(0,1fr)_7rem_6.5rem_2.5rem]";

const PAYMENT_OPTIONS: {
  id: "cash" | "transfer" | "card" | "mixed";
  label: string;
  icon: LucideIcon;
}[] = [
  { id: "cash", label: "Efectivo", icon: Banknote },
  { id: "transfer", label: "Transferencia", icon: ArrowLeftRight },
  { id: "card", label: "Datáfono", icon: CreditCard },
  { id: "mixed", label: "Mixto", icon: Layers },
];

/** Dos montos redondos por encima del total: con qué billetes suelen pagar. */
function suggestedCashAmounts(total: number): number[] {
  if (total <= 0) return [];
  const above = [10_000, 50_000, 100_000]
    .map((step) => Math.ceil(total / step) * step)
    .filter((n) => n > total);
  const out = [...new Set(above)].sort((a, b) => a - b);
  while (out.length < 2) {
    const last = out[out.length - 1] ?? total;
    const step = last >= 200_000 ? 100_000 : 50_000;
    out.push((Math.floor(last / step) + 1) * step);
  }
  return [out[0]!, out[out.length - 1]!];
}

type ProductHit = {
  id: string;
  name: string;
  reference: string | null;
  price_cents: number;
  cost_cents?: number | null;
  stock_quantity?: number | null;
  stock_local?: number | null;
  has_vat?: boolean | null;
  vat_percent?: number | null;
};

type KitHit = {
  id: string;
  name: string;
  price_cents: number;
  max_stock: number;
  available: boolean;
  is_published: boolean;
  item_count: number;
};

type KitCartLine = {
  key: string;
  kit: KitHit;
  quantity: number;
};

type CustomerHit = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  document_id: string | null;
};

type ShipOption =
  | { kind: "pickup"; id: "pickup"; label: string; detail: string }
  | { kind: "address"; id: string; label: string; detail: string };

const PICKUP_SHIP_OPTION: Extract<ShipOption, { kind: "pickup" }> = {
  kind: "pickup",
  id: "pickup",
  label: "Retiro en tienda",
  detail: "El cliente recoge en sucursal.",
};

type LineDiscountMode = "none" | "percent" | "amount";

type CartLine = {
  key: string;
  product: ProductHit;
  quantity: number;
  discountMode: LineDiscountMode;
  discountPercent: number;
  /** Dígitos COP (como efectivo) para descuento fijo sobre neto de línea. */
  discountAmountRaw: string;
  /** Precio cobrado al cliente (con IVA si aplica). Vacío = catálogo. */
  chargedGrossRaw: string;
};

function unitFinalCents(product: ProductHit, wholesalePct: number): number {
  return unitGrossAfterWholesaleCents(
    Number(product.price_cents ?? 0),
    product.has_vat,
    wholesalePct,
  );
}

const LIST_PRICE_ONLY_POLICY: PosPricePolicy = {
  allowHigher: false,
  allowBelow: false,
  allowBelowCost: false,
};

function catalogLineNetCents(line: CartLine, wholesalePct: number): number {
  return (
    unitPriceAfterWholesaleCents(Number(line.product.price_cents ?? 0), wholesalePct) *
    line.quantity
  );
}

function productStock(p: ProductHit): number {
  return Math.max(0, Math.floor(Number(p.stock_local ?? p.stock_quantity ?? 0)));
}

function stockLimitMessage(name: string, stock: number): string {
  if (stock < 1) return `${name} está agotado en el inventario.`;
  return stock === 1
    ? `Solo hay 1 unidad de ${name} en el inventario y ya está en la factura.`
    : `Solo hay ${stock} unidades de ${name} en el inventario y ya están en la factura.`;
}

/** Cobrar vacío o igual al de lista → `null` (precio de catálogo). */
function lineChargedUnitCents(line: CartLine, wholesalePct: number): number | null {
  const typed = parseCopChargedPesosOrNull(line.chargedGrossRaw);
  if (typed == null) return null;
  return typed === unitFinalCents(line.product, wholesalePct) ? null : typed;
}

function effectiveLineDiscountPercent(line: CartLine): number | null {
  if (line.discountMode !== "percent") return null;
  const p = Math.floor(line.discountPercent);
  return p > 0 && p <= 100 ? p : null;
}

function linePricing(
  line: CartLine,
  wholesalePct: number,
  policy: PosPricePolicy,
  discount?: { percent: number | null; amountCents: number },
) {
  return computePosProductLineAmounts({
    priceCatalog: Number(line.product.price_cents ?? 0),
    costCents: line.product.cost_cents,
    hasVat: Boolean(line.product.has_vat),
    wholesalePct,
    quantity: line.quantity,
    chargedUnitCents: lineChargedUnitCents(line, wholesalePct),
    discountPercent: discount ? discount.percent : effectiveLineDiscountPercent(line),
    discountAmountCents: discount
      ? discount.amountCents
      : effectiveLineDiscountAmountCents(line, wholesalePct, policy),
    policy,
  });
}

function lineNetBeforeDiscount(
  line: CartLine,
  wholesalePct: number,
  policy: PosPricePolicy,
): number {
  return linePricing(line, wholesalePct, policy, { percent: null, amountCents: 0 })
    .lineNetBefore;
}

function effectiveLineDiscountAmountCents(
  line: CartLine,
  wholesalePct: number,
  policy: PosPricePolicy,
): number {
  if (line.discountMode !== "amount") return 0;
  const raw = parseCopInputDigitsToInt(line.discountAmountRaw);
  const maxNet = lineNetBeforeDiscount(line, wholesalePct, policy);
  return Math.min(Math.max(0, raw), maxNet);
}

type PaymentTab = "cash" | "transfer" | "card" | "mixed" | "credit";

/** Una fila de la factura: producto o kit. */
function InvoiceLine({
  name,
  badge,
  detail,
  quantity,
  maxQuantity,
  total,
  onQuantity,
  onRemove,
  children,
}: {
  name: string;
  badge?: string;
  detail: ReactNode;
  quantity: number;
  maxQuantity: number;
  total: number;
  onQuantity: (next: number) => void;
  onRemove: () => void;
  children?: ReactNode;
}) {
  return (
    <li className={`py-4 ${panelRowClass}`}>
      <div className={lineGridClass}>
        <div className="min-w-0">
          <p className={`break-words text-base ${panelStrongClass}`}>
            {name}
            {badge ? (
              <span className={`ml-2 text-sm ${panelMutedClass}`}>{badge}</span>
            ) : null}
          </p>
          <p className={`mt-0.5 text-sm ${panelMutedClass}`}>{detail}</p>
        </div>
        <div className="flex items-center justify-between max-sm:-mr-2.5">
          <button
            type="button"
            className={stepBtnClass}
            onClick={() => onQuantity(quantity - 1)}
            disabled={quantity <= 1}
            aria-label={`Quitar una unidad de ${name}`}
          >
            <Minus className="size-4" strokeWidth={1.75} aria-hidden />
          </button>
          <span
            className={`min-w-6 text-center text-base font-medium ${panelStrongClass}`}
            aria-label={`Cantidad: ${quantity}`}
          >
            {quantity}
          </span>
          <button
            type="button"
            className={stepBtnClass}
            onClick={() => onQuantity(quantity + 1)}
            disabled={quantity >= maxQuantity}
            aria-label={`Agregar una unidad de ${name}`}
          >
            <Plus className="size-4" strokeWidth={1.75} aria-hidden />
          </button>
        </div>
        <p
          className={`text-base font-medium max-sm:order-4 max-sm:text-right sm:text-right ${panelStrongClass}`}
        >
          {formatCop(total)}
        </p>
        <button
          type="button"
          onClick={onRemove}
          className="inline-flex min-h-10 items-center justify-self-start rounded-lg text-zinc-500 transition-colors hover:text-[var(--admin-loss)] max-sm:order-3 sm:w-10 sm:justify-center sm:justify-self-end sm:hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-[var(--admin-loss-dark)] dark:sm:hover:bg-zinc-800"
          title="Quitar"
          aria-label={`Quitar ${name}`}
        >
          <span className="text-sm sm:hidden">Quitar</span>
          <Trash2
            className="size-[18px] max-sm:hidden"
            strokeWidth={1.65}
            aria-hidden
          />
        </button>
      </div>
      {children}
    </li>
  );
}

function focusWithoutTouchKeyboard(input: HTMLInputElement | null) {
  if (window.matchMedia("(pointer: fine)").matches) {
    input?.focus({ preventScroll: true });
  }
}

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export function NewInvoiceHeader({
  editQuotation,
}: {
  editQuotation?: QuotationEditDraft;
}) {
  const ref = editQuotation?.invoiceRef;
  return (
    <>
      <Link
        href={
          editQuotation ? `/admin/orders/${editQuotation.orderId}` : "/admin/ventas"
        }
        className={`-ml-1 mb-2 inline-flex min-h-9 items-center gap-1 text-[15px] transition-colors hover:text-zinc-900 dark:hover:text-zinc-100 ${panelMutedClass}`}
      >
        <ChevronLeft className="size-4 shrink-0" strokeWidth={1.75} aria-hidden />
        {editQuotation ? `Cotización ${ref}` : "Ventas"}
      </Link>
      <AdminModuleHeader
        title={editQuotation ? `Editar cotización ${ref}` : "Nueva factura"}
        subtitle={
          editQuotation
            ? "Cambia el cliente, los productos o las cantidades y guarda."
            : undefined
        }
      />
    </>
  );
}

function errorMessage(code: string | undefined): string | null {
  if (!code) return null;
  switch (code) {
    case "validation":
      return "Revisa cliente, productos y cantidades.";
    case "customer":
      return "No se encontró el cliente.";
    case "products":
      return "Algún producto no es válido o ya no existe.";
    case "stock":
      return "Stock insuficiente en tienda para uno o más productos.";
    case "not_quotation":
      return "Esa cotización ya no se puede editar (fue facturada o anulada).";
    case "missing":
      return "No se encontró la cotización.";
    case "credit_customer":
      return "Las facturas a crédito requieren un cliente nominado. No uses Cliente Final.";
    case "credit_full":
      return "Si el abono cubre el total, usa Efectivo, Transferencia, Datáfono o Mixto.";
    case "kits_forbidden":
      return "Kits está apagado en Configuración. Quita los combos de la factura.";
    case "price_floor":
      return POS_PRICE_NOT_ALLOWED_MESSAGE;
    case "below_cost":
      return POS_BELOW_COST_MESSAGE;
    case "db":
      return adminCreateFailedMessage("sale");
    default:
      return "Ocurrió un error al confirmar la factura.";
  }
}

function ConfirmInvoiceButton({
  disabled,
  label,
  onConfirmIntent,
}: {
  disabled: boolean;
  label: string;
  onConfirmIntent: () => void;
}) {
  return (
    <AdminFormSubmitButton
      pendingLabel="Guardando…"
      disabled={disabled}
      data-invoice-confirm="true"
      onPointerDown={onConfirmIntent}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") onConfirmIntent();
      }}
      className={`${panelPrimaryBtnClass} h-[52px] w-full`}
    >
      {label}
    </AdminFormSubmitButton>
  );
}

function onInvoiceFormSubmit(
  e: React.FormEvent<HTMLFormElement>,
  payloadJson: string,
  confirmTapAt: number,
) {
  const submitter = (e.nativeEvent as SubmitEvent).submitter;
  const fromConfirmButton =
    submitter instanceof HTMLButtonElement &&
    submitter.dataset.invoiceConfirm === "true";
  // iPhone Safari a veces manda el submit con submitter null aunque el toque
  // fue «Guardar cotización». El pointerdown del botón deja esta marca.
  const fromRecentTap = Date.now() - confirmTapAt < 1500;
  if (!fromConfirmButton && !fromRecentTap) {
    e.preventDefault();
    return;
  }
  const payloadInput = e.currentTarget.elements.namedItem("payload");
  if (payloadInput instanceof HTMLInputElement) {
    payloadInput.value = payloadJson;
  }
}

export function NewInvoiceForm({
  initialError,
  initialCustomerId,
  editQuotation,
  canUseCredit = true,
  canUseKits = true,
  pricePolicy = LIST_PRICE_ONLY_POLICY,
}: {
  initialError?: string;
  initialCustomerId?: string;
  editQuotation?: QuotationEditDraft;
  canUseCredit?: boolean;
  canUseKits?: boolean;
  pricePolicy?: PosPricePolicy;
}) {
  const canEditLinePrice = pricePolicy.allowHigher || pricePolicy.allowBelow;
  const editingQuotation = Boolean(editQuotation);
  const quickNameInputRef = useRef<HTMLInputElement>(null);
  const customerSearchInputRef = useRef<HTMLInputElement>(null);
  const productSearchInputRef = useRef<HTMLInputElement>(null);
  const [previousCustomer, setPreviousCustomer] = useState<CustomerHit | null>(null);
  const confirmTapAtRef = useRef(0);
  const [quickModalOpen, setQuickModalOpen] = useState(false);
  const [quickName, setQuickName] = useState("");
  const [quickDocument, setQuickDocument] = useState("");
  const [quickError, setQuickError] = useState<string | null>(null);
  const [quickPending, setQuickPending] = useState(false);

  const [productQuery, setProductQuery] = useState("");
  const debouncedProductQ = useDebounced(productQuery, 280);
  const [productHits, setProductHits] = useState<ProductHit[]>([]);
  const [pricingOpenKey, setPricingOpenKey] = useState<string | null>(null);
  const [stockNotice, setStockNotice] = useState<string | null>(null);
  const [productLoading, setProductLoading] = useState(false);

  const [kitHits, setKitHits] = useState<KitHit[]>([]);
  const [kitLoading, setKitLoading] = useState(false);

  const [customerQuery, setCustomerQuery] = useState("");
  const debouncedCustomerQ = useDebounced(customerQuery, 280);
  const [customerHits, setCustomerHits] = useState<CustomerHit[]>([]);
  const [customerLoading, setCustomerLoading] = useState(false);
  const [customerSearchError, setCustomerSearchError] = useState<string | null>(
    null,
  );

  const [customer, setCustomer] = useState<CustomerHit | null>(() =>
    editQuotation
      ? {
          id: editQuotation.customer.id,
          name: editQuotation.customer.name,
          email: editQuotation.customer.email,
          phone: editQuotation.customer.phone,
          document_id: editQuotation.customer.document_id,
        }
      : null,
  );
  const [customerWholesalePct, setCustomerWholesalePct] = useState(0);
  const [posCustomerKind, setPosCustomerKind] = useState<"retail" | "wholesale">("retail");
  const [shipOptions, setShipOptions] = useState<ShipOption[]>([]);
  const [shipChoice, setShipChoice] = useState<string | null>(null);
  const [shipLoading, setShipLoading] = useState(false);
  const [submissionId] = useState(() =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `pos_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`,
  );
  /** Evita un segundo fetch de pos-profile cuando ya aplicamos el perfil (p. ej. ?customer=). */
  const profileAppliedForIdRef = useRef<string | null>(null);
  const shipLoadGenRef = useRef(0);
  const editShipHydratedRef = useRef(false);

  const [lines, setLines] = useState<CartLine[]>(() =>
    (editQuotation?.lines ?? []).map((l) => {
      const hasPct = l.discountPercent != null && l.discountPercent > 0;
      const hasAmt = !hasPct && l.discountAmountCents > 0;
      const catalogGross = unitPriceGrossCents(
        unitPriceAfterWholesaleCents(l.price_cents, 0),
        l.has_vat,
        l.vat_percent,
      );
      const savedUnit = Math.max(0, Math.floor(Number(l.unitPriceCents ?? 0)));
      const chargedGrossRaw =
        !hasPct && !hasAmt && savedUnit !== catalogGross
          ? sanitizeCopIntegerTyping(String(savedUnit))
          : "";
      return {
        key: crypto.randomUUID(),
        product: {
          id: l.productId,
          name: l.name,
          reference: l.reference,
          price_cents: l.price_cents,
          cost_cents: l.cost_cents,
          stock_local: l.stock_local,
          stock_quantity: l.stock_local,
          has_vat: l.has_vat,
          vat_percent: l.vat_percent,
        },
        quantity: l.quantity,
        discountMode: hasPct ? "percent" : hasAmt ? "amount" : "none",
        discountPercent: hasPct ? l.discountPercent! : 0,
        discountAmountRaw: hasAmt ? String(l.discountAmountCents) : "",
        chargedGrossRaw,
      };
    }),
  );
  const [kitLines, setKitLines] = useState<KitCartLine[]>(() =>
    (editQuotation?.kitLines ?? []).map((k) => ({
      key: crypto.randomUUID(),
      kit: {
        id: k.kitId,
        name: k.name,
        price_cents: k.price_cents,
        max_stock: k.max_stock,
        available: k.available,
        is_published: k.is_published,
        item_count: k.item_count,
      },
      quantity: k.quantity,
    })),
  );
  const [payment, setPayment] = useState<PaymentTab>("cash");
  const [documentKind, setDocumentKind] = useState<"sale" | "quotation">(
    editingQuotation ? "quotation" : "sale",
  );

  useEffect(() => {
    if (!canUseCredit && payment === "credit") setPayment("cash");
  }, [canUseCredit, payment]);
  const [cashGivenRaw, setCashGivenRaw] = useState("");
  const [transferRef, setTransferRef] = useState("");
  const [mixedCashRaw, setMixedCashRaw] = useState("");
  const [mixedTransferRaw, setMixedTransferRaw] = useState("");
  const [mixedElectronic, setMixedElectronic] =
    useState<PosElectronicMethod>("transfer");
  const [creditCashRaw, setCreditCashRaw] = useState("");
  const [creditTransferRaw, setCreditTransferRaw] = useState("");

  useEffect(() => {
    focusWithoutTouchKeyboard(productSearchInputRef.current);
  }, []);

  const closeQuickCustomerModal = useCallback(() => {
    setQuickModalOpen(false);
    setQuickError(null);
    setQuickName("");
    setQuickDocument("");
  }, []);

  const applyPosProfile = useCallback(
    (json: {
      shipOptions?: ShipOption[];
      customer?: {
        customer_kind?: string | null;
        wholesale_discount_percent?: number | null;
      };
    }) => {
      const options =
        json.shipOptions && json.shipOptions.length > 0
          ? json.shipOptions
          : [PICKUP_SHIP_OPTION];
      setShipOptions(options);

      const savedShip = editQuotation?.shippingAddress?.trim() ?? "";
      if (!editShipHydratedRef.current && savedShip) {
        editShipHydratedRef.current = true;
        const isPickup =
          /retiro\s+en\s+tienda/i.test(savedShip) ||
          savedShip.toLowerCase() === "pickup";
        if (isPickup) {
          setShipChoice("pickup");
        } else {
          const match = options.find(
            (o) =>
              o.kind === "address" &&
              (savedShip.includes(o.detail) ||
                savedShip.includes(o.label) ||
                `${o.label} — ${o.detail}` === savedShip ||
                `${o.label} - ${o.detail}` === savedShip),
          );
          setShipChoice(match?.id ?? options[0]!.id);
        }
      } else {
        setShipChoice((cur) =>
          cur && options.some((o) => o.id === cur) ? cur : options[0]!.id,
        );
      }
      setPosCustomerKind(parseStoreCustomerKind(json.customer?.customer_kind));
      setCustomerWholesalePct(
        wholesaleDiscountPercentFromRow(json.customer ?? {}),
      );
    },
    [editQuotation?.shippingAddress],
  );

  const loadCustomerProfile = useCallback(
    async (id: string) => {
      const gen = ++shipLoadGenRef.current;
      // Retiro en tienda al instante: no bloquear Envío ni Confirmar.
      setShipOptions([PICKUP_SHIP_OPTION]);
      setShipChoice("pickup");
      setShipLoading(true);
      try {
        const res = await fetch(`/api/admin/customers/${id}/pos-profile`, {
          cache: "no-store",
        });
        if (gen !== shipLoadGenRef.current) return;
        if (!res.ok) {
          setCustomerWholesalePct(0);
          setPosCustomerKind("retail");
          return;
        }
        const json = (await res.json()) as {
          shipOptions?: ShipOption[];
          customer?: {
            customer_kind?: string | null;
            wholesale_discount_percent?: number | null;
          };
        };
        if (gen !== shipLoadGenRef.current) return;
        applyPosProfile(json);
        profileAppliedForIdRef.current = id;
      } finally {
        if (gen === shipLoadGenRef.current) setShipLoading(false);
      }
    },
    [applyPosProfile],
  );

  const searchCustomers = useCallback(async (q: string, signal?: AbortSignal) => {
    const trimmed = q.trim();
    if (trimmed.length < 1) {
      setCustomerHits([]);
      setCustomerSearchError(null);
      return;
    }
    setCustomerLoading(true);
    setCustomerSearchError(null);
    const { signal: timed, cleanup } = abortSignalWithTimeout(
      ADMIN_SEARCH_TIMEOUT_MS,
      signal,
    );
    try {
      const res = await fetch(
        `/api/admin/customers-search?q=${encodeURIComponent(trimmed)}`,
        { cache: "no-store", signal: timed },
      );
      if (!res.ok) {
        if (!timed.aborted) {
          setCustomerHits([]);
          setCustomerSearchError(
            res.status === 401
              ? "Sesión expirada. Recarga e inicia sesión."
              : "No se pudo buscar. Toca para reintentar.",
          );
        }
        return;
      }
      const j = (await res.json()) as { customers?: CustomerHit[] };
      if (!timed.aborted) {
        setCustomerHits(j.customers ?? []);
        setCustomerSearchError(null);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        // Abort del useEffect (cleanup): no mostrar error.
        if (signal?.aborted) return;
        setCustomerHits([]);
        setCustomerSearchError("La búsqueda tardó demasiado. Reintenta.");
        return;
      }
      if (!signal?.aborted) {
        setCustomerHits([]);
        setCustomerSearchError("No se pudo buscar. Reintenta.");
      }
    } finally {
      cleanup();
      if (!signal?.aborted) setCustomerLoading(false);
    }
  }, []);

  useEffect(() => {
    if (editQuotation) return;
    if (!initialCustomerId) return;
    let cancelled = false;
    profileAppliedForIdRef.current = null;
    setShipOptions([PICKUP_SHIP_OPTION]);
    setShipChoice("pickup");
    setShipLoading(true);
    void fetch(`/api/admin/customers/${initialCustomerId}/pos-profile`, {
      cache: "no-store",
    })
      .then(async (res) => {
        if (!res.ok || cancelled) return;
        const json = (await res.json()) as {
          shipOptions?: ShipOption[];
          customer?: {
            id: string;
            name: string;
            email?: string | null;
            phone?: string | null;
            document_id?: string | null;
            customer_kind?: string | null;
            wholesale_discount_percent?: number | null;
          };
        };
        const c = json.customer;
        if (!c?.id || cancelled) return;
        applyPosProfile(json);
        profileAppliedForIdRef.current = c.id;
        setCustomer({
          id: c.id,
          name: c.name,
          email: c.email ?? null,
          phone: c.phone ?? null,
          document_id: c.document_id ?? null,
        });
        setCustomerQuery("");
        setCustomerHits([]);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setShipLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [initialCustomerId, applyPosProfile]);

  useEffect(() => {
    if (!customer) {
      profileAppliedForIdRef.current = null;
      setShipOptions([]);
      setShipChoice(null);
      setPosCustomerKind("retail");
      setCustomerWholesalePct(0);
      setShipLoading(false);
      return;
    }
    if (profileAppliedForIdRef.current === customer.id) return;
    void loadCustomerProfile(customer.id);
  }, [customer, loadCustomerProfile]);

  useEffect(() => {
    if (!quickModalOpen) return;
    const t = window.setTimeout(() => quickNameInputRef.current?.focus(), 50);
    return () => window.clearTimeout(t);
  }, [quickModalOpen]);

  useEffect(() => {
    if (!quickModalOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") closeQuickCustomerModal();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [quickModalOpen, closeQuickCustomerModal]);

  async function submitQuickCustomer(e: React.FormEvent) {
    e.preventDefault();
    if (quickPending) return;
    setQuickError(null);
    setQuickPending(true);
    const res = await createQuickStoreCustomer({
      name: quickName,
      document_id: quickDocument,
    });
    setQuickPending(false);
    if (!res.ok) {
      if (res.code === "auth") {
        setQuickError("Sesión expirada. Recarga la página e inicia sesión de nuevo.");
      } else if (res.code === "forbidden") {
        setQuickError("No tienes permiso para crear clientes.");
      } else if (res.code === "duplicate_document") {
        setQuickError("Ya existe un cliente con esa cédula o documento.");
      } else if (res.code === "name") {
        setQuickError("El nombre es obligatorio.");
      } else {
        setQuickError(adminCreateFailedMessage("customer"));
      }
      return;
    }
    setCustomer({
      id: res.customer.id,
      name: res.customer.name,
      email: res.customer.email,
      phone: res.customer.phone,
      document_id: res.customer.document_id,
    });
    setCustomerQuery("");
    setCustomerHits([]);
    closeQuickCustomerModal();
  }

  useEffect(() => {
    const q = debouncedProductQ.trim();
    if (q.length < 1) {
      setProductHits([]);
      return;
    }
    const ac = new AbortController();
    const { signal: timed, cleanup } = abortSignalWithTimeout(
      ADMIN_SEARCH_TIMEOUT_MS,
      ac.signal,
    );
    setProductLoading(true);
    void fetch(`/api/admin/products-search?q=${encodeURIComponent(q)}`, {
      signal: timed,
    })
      .then(async (r) => {
        if (!r.ok) return { products: [] as ProductHit[] };
        return r.json() as Promise<{ products?: ProductHit[] }>;
      })
      .then((j) => {
        if (!ac.signal.aborted) setProductHits(j.products ?? []);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (!ac.signal.aborted) setProductHits([]);
      })
      .finally(() => {
        cleanup();
        if (!ac.signal.aborted) setProductLoading(false);
      });
    return () => {
      ac.abort();
      cleanup();
    };
  }, [debouncedProductQ]);

  useEffect(() => {
    if (!canUseKits) {
      setKitHits([]);
      setKitLoading(false);
      return;
    }
    const q = debouncedProductQ.trim();
    if (q.length < 1) {
      setKitHits([]);
      return;
    }
    const ac = new AbortController();
    const { signal: timed, cleanup } = abortSignalWithTimeout(
      ADMIN_SEARCH_TIMEOUT_MS,
      ac.signal,
    );
    setKitLoading(true);
    void fetch(`/api/admin/kits-search?q=${encodeURIComponent(q)}`, {
      signal: timed,
    })
      .then(async (r) => {
        if (!r.ok) return { kits: [] as KitHit[] };
        return r.json() as Promise<{ kits?: KitHit[] }>;
      })
      .then((j) => {
        if (!ac.signal.aborted) setKitHits(j.kits ?? []);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (!ac.signal.aborted) setKitHits([]);
      })
      .finally(() => {
        cleanup();
        if (!ac.signal.aborted) setKitLoading(false);
      });
    return () => {
      ac.abort();
      cleanup();
    };
  }, [debouncedProductQ, canUseKits]);

  useEffect(() => {
    const ac = new AbortController();
    void searchCustomers(debouncedCustomerQ, ac.signal);
    return () => ac.abort();
  }, [debouncedCustomerQ, searchCustomers]);

  useEffect(() => {
    function refreshCustomerSearch() {
      if (document.visibilityState !== "visible") return;
      const q = debouncedCustomerQ.trim();
      if (q.length < 1) return;
      void searchCustomers(q);
    }
    window.addEventListener("focus", refreshCustomerSearch);
    document.addEventListener("visibilitychange", refreshCustomerSearch);
    return () => {
      window.removeEventListener("focus", refreshCustomerSearch);
      document.removeEventListener("visibilitychange", refreshCustomerSearch);
    };
  }, [debouncedCustomerQ, searchCustomers]);

  const kitSubtotalCents = useMemo(() => {
    let s = 0;
    for (const line of kitLines) {
      s += line.kit.price_cents * line.quantity;
    }
    return s;
  }, [kitLines]);

  const pricingByKey = useMemo(() => {
    const m = new Map<string, ReturnType<typeof linePricing>>();
    for (const line of lines) {
      m.set(line.key, linePricing(line, customerWholesalePct, pricePolicy));
    }
    return m;
  }, [lines, customerWholesalePct, pricePolicy]);

  const subtotalCents = useMemo(() => {
    let s = kitSubtotalCents;
    for (const p of pricingByKey.values()) s += p.lineNetAfter;
    return s;
  }, [pricingByKey, kitSubtotalCents]);

  const wholesaleSavingsNetCents = useMemo(() => {
    if (customerWholesalePct <= 0) return 0;
    let s = 0;
    for (const line of lines) {
      s += catalogLineNetCents(line, 0) - catalogLineNetCents(line, customerWholesalePct);
    }
    return s;
  }, [lines, customerWholesalePct]);

  const catalogNetSubtotalCents = useMemo(() => {
    let s = 0;
    for (const line of lines) {
      s += catalogLineNetCents(line, 0);
    }
    return s;
  }, [lines]);

  const vatCents = useMemo(() => {
    let s = 0;
    for (const line of lines) {
      const p = pricingByKey.get(line.key);
      if (p) s += p.unitFinal * line.quantity - p.lineNetAfter;
    }
    return s;
  }, [lines, pricingByKey]);

  const priceBlockedMessage = useMemo(() => {
    const priced = [...pricingByKey.values()];
    if (priced.some((p) => p.belowCost)) return POS_BELOW_COST_MESSAGE;
    if (priced.some((p) => p.violatesPolicy)) return POS_PRICE_NOT_ALLOWED_MESSAGE;
    return null;
  }, [pricingByKey]);
  const priceBlocked = priceBlockedMessage != null;

  const totalCents = subtotalCents + vatCents;

  const cartStockExceeded = useMemo(() => {
    const byId = new Map<string, number>();
    const stockById = new Map<string, number>();
    for (const l of lines) {
      const pid = l.product.id;
      byId.set(pid, (byId.get(pid) ?? 0) + l.quantity);
      if (!stockById.has(pid)) {
        stockById.set(
          pid,
          Number(l.product.stock_local ?? l.product.stock_quantity ?? 0),
        );
      }
    }
    for (const [pid, sum] of byId) {
      if (sum > (stockById.get(pid) ?? 0)) return true;
    }
    for (const kl of kitLines) {
      let sum = 0;
      for (const l of kitLines) {
        if (l.kit.id === kl.kit.id) sum += l.quantity;
      }
      if (sum > kl.kit.max_stock) return true;
    }
    return false;
  }, [lines, kitLines]);

  const selectedShipOption = useMemo(
    () => shipOptions.find((o) => o.id === shipChoice) ?? null,
    [shipOptions, shipChoice],
  );

  const cashGivenCents = parseCopInputDigitsToInt(cashGivenRaw);
  const mixedCashCents = parseCopInputDigitsToInt(mixedCashRaw);
  const mixedTransferCents = parseCopInputDigitsToInt(mixedTransferRaw);
  const creditCashCents = parseCopInputDigitsToInt(creditCashRaw);
  const creditTransferCents = parseCopInputDigitsToInt(creditTransferRaw);
  const creditDownCents = creditCashCents + creditTransferCents;
  const creditPendingCents = Math.max(0, totalCents - creditDownCents);
  const creditCustomerBlocked =
    payment === "credit" &&
    (customer == null || isDefaultPosCustomerName(customer.name));
  const creditDownOk = creditDownCents < totalCents;

  const changeCents =
    payment === "cash" && cashGivenCents >= totalCents
      ? cashGivenCents - totalCents
      : null;

  const cashShort = cashGivenCents > 0 && cashGivenCents < totalCents;

  const mixedOk =
    mixedCashCents + mixedTransferCents === totalCents && totalCents > 0;

  /** Efectivo y transferencia no exigen campos extra; el monto en efectivo es solo ayuda para el vuelto. */
  const paymentOk =
    documentKind === "quotation" ||
    (payment === "mixed"
      ? mixedOk
      : payment === "credit"
        ? creditDownOk && !creditCustomerBlocked
        : true);

  const canSubmit =
    customer !== null &&
    (lines.length > 0 || kitLines.length > 0) &&
    (totalCents > 0 || (pricePolicy.allowBelow && totalCents === 0)) &&
    shipChoice !== null &&
    shipChoice !== "" &&
    (documentKind === "quotation" || !cartStockExceeded) &&
    paymentOk &&
    !priceBlocked;

  function selectCustomer(c: CustomerHit) {
    setCustomer(c);
    setCustomerQuery("");
    setCustomerHits([]);
  }

  function openQuickCustomer() {
    setQuickError(null);
    setQuickModalOpen(true);
  }

  /** «Cambiar» recuerda el cliente para poder volver con «Cancelar». */
  function changeCustomer() {
    setPreviousCustomer(customer);
    clearCustomer();
  }

  function clearCustomer() {
    setCustomer(null);
    setCustomerWholesalePct(0);
    setPosCustomerKind("retail");
    setShipChoice(null);
    setShipOptions([]);
    setCustomerQuery("");
    setCustomerHits([]);
    window.setTimeout(() => customerSearchInputRef.current?.focus(), 0);
  }

  /** Lo escrito todavía no se ha buscado: los resultados son de la búsqueda anterior. */
  const searchTyping = productQuery.trim() !== debouncedProductQ.trim();
  /** «kit…» o «combo…»: los kits van de primeros para no quedar debajo de los productos. */
  const kitsFirst = canUseKits && /^(kit|combo)/i.test(productQuery.trim());

  function onProductSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    if (searchTyping || productLoading) return;
    const product =
      productHits.find((p) => productStock(p) >= 1) ?? productHits[0];
    const kit = kitHits.find((k) => k.available && k.max_stock >= 1);
    if (kitLoading && (kitsFirst || !product)) return;
    // Enter agrega lo primero que se ve en la lista.
    if (kit && (kitsFirst || !product)) addKit(kit);
    else if (product) addProduct(product);
  }

  function onCustomerSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    if (customerLoading) return;
    const first = customerHits[0];
    if (first) selectCustomer(first);
  }

  function addProduct(p: ProductHit) {
    const stock = productStock(p);
    const inCart = lines.reduce(
      (sum, l) => (l.product.id === p.id ? sum + l.quantity : sum),
      0,
    );
    const canAdd = inCart + 1 <= stock;
    setStockNotice(canAdd ? null : stockLimitMessage(p.name, stock));
    setLines((prev) => {
      // La búsqueda trae el inventario de ahora: se lo pasamos a las líneas ya cargadas.
      const next = prev.map((l) =>
        l.product.id === p.id
          ? {
              ...l,
              product: {
                ...l.product,
                stock_local: p.stock_local,
                stock_quantity: p.stock_quantity,
              },
            }
          : l,
      );
      if (!canAdd) return next;
      // Suma en la misma línea, salvo que tenga precio o descuento propio.
      const idx = next.findIndex(
        (l) =>
          l.product.id === p.id &&
          l.discountMode === "none" &&
          l.chargedGrossRaw.trim() === "",
      );
      if (idx >= 0) {
        return next.map((l, i) =>
          i === idx ? { ...l, quantity: l.quantity + 1 } : l,
        );
      }
      return [
        ...next,
        {
          key: crypto.randomUUID(),
          product: p,
          quantity: 1,
          discountMode: "none",
          discountPercent: 0,
          discountAmountRaw: "",
          chargedGrossRaw: "",
        },
      ];
    });
    setProductQuery("");
    setProductHits([]);
    setKitHits([]);
    focusWithoutTouchKeyboard(productSearchInputRef.current);
  }

  function setQty(key: string, q: number) {
    setStockNotice(null);
    setLines((prev) => {
      const line = prev.find((l) => l.key === key);
      if (!line) return prev;
      const stock = Number(line.product.stock_local ?? line.product.stock_quantity ?? 0);
      let usedElsewhere = 0;
      for (const l of prev) {
        if (l.product.id === line.product.id && l.key !== key) usedElsewhere += l.quantity;
      }
      const maxQty = Math.max(1, stock - usedElsewhere);
      const next = Math.max(1, Math.min(maxQty, Math.floor(q)));
      return prev.map((l) => (l.key === key ? { ...l, quantity: next } : l));
    });
  }

  function removeLine(key: string) {
    setStockNotice(null);
    setLines((prev) => prev.filter((l) => l.key !== key));
  }

  function addKit(k: KitHit) {
    if (!k.available || k.max_stock < 1) return;
    setKitLines((prev) => {
      let sum = 0;
      for (const l of prev) {
        if (l.kit.id === k.id) sum += l.quantity;
      }
      if (sum + 1 > k.max_stock) return prev;
      const idx = prev.findIndex((l) => l.kit.id === k.id);
      if (idx >= 0) {
        return prev.map((l, i) =>
          i === idx ? { ...l, quantity: l.quantity + 1 } : l,
        );
      }
      return [
        ...prev,
        { key: crypto.randomUUID(), kit: k, quantity: 1 },
      ];
    });
    setProductQuery("");
    setProductHits([]);
    setKitHits([]);
    focusWithoutTouchKeyboard(productSearchInputRef.current);
  }

  function setKitQty(key: string, q: number) {
    setKitLines((prev) => {
      const line = prev.find((l) => l.key === key);
      if (!line) return prev;
      let usedElsewhere = 0;
      for (const l of prev) {
        if (l.kit.id === line.kit.id && l.key !== key) usedElsewhere += l.quantity;
      }
      const maxQty = Math.max(1, line.kit.max_stock - usedElsewhere);
      const next = Math.max(1, Math.min(maxQty, Math.floor(q)));
      return prev.map((l) => (l.key === key ? { ...l, quantity: next } : l));
    });
  }

  function removeKitLine(key: string) {
    setKitLines((prev) => prev.filter((l) => l.key !== key));
  }

  function setLineDiscountMode(key: string, mode: LineDiscountMode) {
    setLines((prev) =>
      prev.map((line) =>
        line.key !== key
          ? line
          : {
              ...line,
              discountMode: mode,
              ...(mode === "none"
                ? { discountPercent: 0, discountAmountRaw: "" }
                : mode === "percent"
                  ? { discountAmountRaw: "" }
                  : { discountPercent: 0 }),
            },
      ),
    );
  }

  function setLineDiscountPercent(key: string, v: number) {
    setLines((prev) =>
      prev.map((line) => (line.key === key ? { ...line, discountPercent: v } : line)),
    );
  }

  function setLineDiscountAmountRaw(key: string, raw: string) {
    setLines((prev) =>
      prev.map((line) => (line.key === key ? { ...line, discountAmountRaw: raw } : line)),
    );
  }

  function setLineChargedGross(key: string, raw: string) {
    setLines((prev) =>
      prev.map((line) => (line.key === key ? { ...line, chargedGrossRaw: raw } : line)),
    );
  }

  const payloadJson = useMemo(() => {
    if (!customer) return "";
    let address: string | null = null;
    if (!shipChoice || shipChoice === "pickup") {
      address = "Retiro en tienda";
    } else {
      const opt = shipOptions.find((o) => o.id === shipChoice);
      if (!opt || opt.kind === "pickup") {
        address = "Retiro en tienda";
      } else {
        address = [opt.label, opt.detail].filter(Boolean).join(" — ");
      }
    }
    const phone = customer.phone?.trim() || null;
    return JSON.stringify({
      customerId: customer.id,
      quotationOrderId: editQuotation?.orderId ?? null,
      lines: lines.map((l) => {
        const pct = effectiveLineDiscountPercent(l);
        const amt =
          pct != null
            ? 0
            : effectiveLineDiscountAmountCents(l, customerWholesalePct, pricePolicy);
        const chargedUnitCents = lineChargedUnitCents(l, customerWholesalePct);
        return {
          productId: l.product.id,
          quantity: l.quantity,
          discountPercent: pct,
          discountAmountCents: amt,
          chargedUnitCents,
        };
      }),
      kitLines: kitLines.map((l) => ({
        kitId: l.kit.id,
        quantity: l.quantity,
      })),
      paymentMethod: payment,
      documentKind: editingQuotation ? "quotation" : documentKind,
      ...(payment === "mixed"
        ? {
            mixedCashCents: mixedCashCents,
            mixedTransferCents: mixedTransferCents,
            mixedElectronicMethod: mixedElectronic,
          }
        : {}),
      ...(payment === "credit"
        ? {
            creditCashCents: creditCashCents,
            creditTransferCents: creditTransferCents,
          }
        : {}),
      shippingAddress: address,
      shippingPhone: phone,
      submissionId,
    });
  }, [
    customer,
    lines,
    kitLines,
    payment,
    documentKind,
    editingQuotation,
    editQuotation?.orderId,
    mixedCashCents,
    mixedTransferCents,
    mixedElectronic,
    creditCashCents,
    creditTransferCents,
    shipChoice,
    shipOptions,
    customerWholesalePct,
    pricePolicy,
    submissionId,
  ]);

  const banner = errorMessage(initialError);

  const isQuotation = documentKind === "quotation";
  const productResults = productHits.map((p) => {
    const stock = Number(p.stock_local ?? p.stock_quantity ?? 0);
    return (
      <button
        key={p.id}
        type="button"
        onClick={() => addProduct(p)}
        disabled={stock < 1}
        className={resultBtnClass}
      >
        <span className={panelStrongClass}>{p.name}</span>
        <span className={`text-sm ${panelMutedClass}`}>
          {p.reference ? `${p.reference} · ` : null}
          {formatCop(unitFinalCents(p, customerWholesalePct))}
          {stock < 1
            ? " · Agotado"
            : stock < 6
              ? ` · Quedan ${stock}`
              : null}
        </span>
      </button>
    );
  });
  const kitResults = kitHits.map((k) => (
    <button
      key={k.id}
      type="button"
      onClick={() => addKit(k)}
      disabled={!k.available || k.max_stock < 1}
      className={resultBtnClass}
    >
      <span className={panelStrongClass}>{k.name}</span>
      <span className={`text-sm ${panelMutedClass}`}>
        Kit · {formatCop(k.price_cents)}
        {k.item_count > 0 ? ` · ${k.item_count} productos` : null}
        {k.max_stock < 1
            ? " · Agotado"
            : k.max_stock < 6
              ? ` · Quedan ${k.max_stock}`
              : null}
        {!k.is_published ? " · Borrador" : null}
      </span>
    </button>
  ));
  const searchLabel = canUseKits
    ? "Buscar producto o kit por nombre o código"
    : "Buscar producto por nombre o código";
  const hasItems = lines.length > 0 || kitLines.length > 0;
  const cashSuggestions = suggestedCashAmounts(totalCents);
  const totalLabel = isQuotation ? "Total cotizado" : "Total";
  const confirmLabel = editingQuotation
    ? "Guardar cambios"
    : isQuotation
      ? "Guardar cotización"
      : payment === "credit"
        ? "Facturar a crédito"
        : "Cobrar";
  const blockedReason = canSubmit
    ? null
    : !hasItems
      ? "Agrega al menos un producto."
      : customer == null
        ? "Elige un cliente."
        : shipChoice == null || shipChoice === ""
          ? "Elige cómo se entrega."
          : priceBlocked
            ? priceBlockedMessage
            : !isQuotation && cartStockExceeded
              ? "Hay líneas sin inventario. Ajusta las cantidades o guarda como cotización."
              : !paymentOk
                ? "Revisa el pago."
                : "Revisa los datos para poder guardar.";

  return (
    <div className="mt-4">
      {banner ? (
        <p role="alert" className={`mb-4 text-[15px] ${panelErrorTextClass}`}>
          {banner}
        </p>
      ) : null}

      <form
        action={createPosInvoiceAction}
        onSubmit={(e) =>
          onInvoiceFormSubmit(e, payloadJson, confirmTapAtRef.current)
        }
      >
        <input type="hidden" name="payload" value={payloadJson} readOnly />

        <div className="flex min-w-0 flex-col xl:grid xl:grid-cols-[minmax(0,1fr)_23rem] xl:items-start xl:gap-x-12 2xl:gap-x-[72px]">
          <div className="min-w-0">
            <section
              className="mb-4 grid gap-x-5 gap-y-2 sm:mb-5 sm:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]"
              aria-label="Cliente y entrega"
            >
              <div className={topFieldClass}>
                <p className={topLabelClass}>Cliente</p>
                {customer && customerQuery.trim().length === 0 ? (
                  <div className="flex h-11 min-w-0 items-center gap-3 rounded-lg border border-zinc-300 px-3 text-[15px] dark:border-zinc-700 dark:bg-zinc-900">
                    <span className="min-w-0 flex-1 truncate">
                      <Link
                        href={`/admin/customers/${customer.id}`}
                        className={`underline-offset-2 hover:underline ${panelStrongClass}`}
                        title={`Ver ficha de ${customer.name}`}
                      >
                        {customer.name}
                      </Link>
                      {posCustomerKind === "wholesale" ? (
                        <span className={panelMutedClass}>
                          {" "}
                          · Mayorista
                          {customerWholesalePct > 0 ? ` ${customerWholesalePct}%` : ""}
                        </span>
                      ) : null}
                    </span>
                    <button
                      type="button"
                      onClick={changeCustomer}
                      className={`${textBtnClass} shrink-0 ${panelLinkClass}`}
                      aria-label="Cambiar cliente"
                    >
                      Cambiar
                    </button>
                    <button
                      type="button"
                      onClick={openQuickCustomer}
                      className={`${textBtnClass} shrink-0 ${panelLinkClass}`}
                      aria-label="Nuevo cliente"
                    >
                      Nuevo
                    </button>
                  </div>
                ) : (
                  <div className="relative min-w-0">
                    <input
                      ref={customerSearchInputRef}
                      value={customerQuery}
                      onChange={(e) => setCustomerQuery(e.target.value)}
                      onKeyDown={onCustomerSearchKeyDown}
                      placeholder="Nombre o cédula"
                      aria-label="Buscar cliente por nombre, cédula, correo o teléfono"
                      className={`${inputClass} !pr-20`}
                      autoComplete="off"
                    />
                    <button
                      type="button"
                      onClick={
                        previousCustomer
                          ? () => selectCustomer(previousCustomer)
                          : openQuickCustomer
                      }
                      className={`${textBtnClass} absolute right-3 top-0 ${panelLinkClass}`}
                    >
                      {previousCustomer ? "Cancelar" : "Nuevo"}
                    </button>
                    {customerQuery.trim().length > 0 ? (
                      <div className={resultsPanelClass}>
                        {customerLoading ? (
                          <p className={resultNoteClass}>Buscando…</p>
                        ) : customerSearchError ? (
                          <button
                            type="button"
                            onClick={() => void searchCustomers(customerQuery.trim())}
                            className={`${resultBtnClass} ${panelWarnTextClass}`}
                          >
                            {customerSearchError}
                          </button>
                        ) : customerHits.length === 0 ? (
                          <>
                            <p className={resultNoteClass}>Sin resultados.</p>
                            <button
                              type="button"
                              onClick={openQuickCustomer}
                              className={`${resultBtnClass} ${panelLinkClass}`}
                            >
                              Crear cliente nuevo
                            </button>
                          </>
                        ) : (
                          customerHits.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => selectCustomer(c)}
                              className={resultBtnClass}
                            >
                              <span className={panelStrongClass}>{c.name}</span>
                              <span
                                className={`break-all text-sm ${panelMutedClass}`}
                              >
                                {[c.document_id, c.email, c.phone]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </span>
                            </button>
                          ))
                        )}
                      </div>
                    ) : null}
                  </div>
                )}
              </div>

              <div className={topFieldClass}>
                <label htmlFor="invoice-ship" className={topLabelClass}>
                  Entrega
                </label>
                <div className="min-w-0">
                {!customer ? (
                  <p className={`py-2.5 text-[15px] ${panelMutedClass}`}>
                    Elige primero un cliente.
                  </p>
                ) : (
                  <>
                    <select
                      id="invoice-ship"
                      value={shipChoice ?? shipOptions[0]?.id ?? "pickup"}
                      onChange={(e) => setShipChoice(e.target.value || null)}
                      className={inputClass}
                    >
                      {(shipOptions.length > 0
                        ? shipOptions
                        : [PICKUP_SHIP_OPTION]
                      ).map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.label}
                          {o.kind === "address" ? ` — ${o.detail}` : ""}
                        </option>
                      ))}
                    </select>
                    {shipLoading ? (
                      <p className={`mt-1.5 text-sm ${panelMutedClass}`}>
                        Buscando direcciones…
                      </p>
                    ) : selectedShipOption?.kind === "address" ? (
                      <p
                        className={`mt-1.5 whitespace-pre-line break-words text-sm ${panelMutedClass}`}
                      >
                        {selectedShipOption.detail}
                      </p>
                    ) : null}
                  </>
                )}
                </div>
              </div>
            </section>

            <section aria-label={canUseKits ? "Productos y kits" : "Productos"}>
              <div className="relative">
                <input
                  ref={productSearchInputRef}
                  value={productQuery}
                  onChange={(e) => setProductQuery(e.target.value)}
                  onKeyDown={onProductSearchKeyDown}
                  placeholder={searchLabel}
                  aria-label={searchLabel}
                  className={`${inputClass} !h-[52px] !px-4 !text-base`}
                  autoComplete="off"
                />
                {productQuery.trim().length > 0 ? (
                  <div className={resultsPanelClass}>
                    {(productHits.length === 0 || (kitsFirst && kitLoading)) &&
                    kitHits.length === 0 ? (
                      <p className={resultNoteClass}>
                        {searchTyping || productLoading || kitLoading
                          ? "Buscando…"
                          : "Sin resultados."}
                      </p>
                    ) : null}
                    {kitsFirst ? kitResults : null}
                    {kitsFirst && kitLoading ? null : productResults}
                    {kitsFirst ? null : kitResults}
                  </div>
                ) : null}
              </div>
              {stockNotice ? (
                <p
                  role="alert"
                  className={`mt-2 text-[15px] ${panelWarnTextClass}`}
                >
                  {stockNotice}
                </p>
              ) : null}
            </section>

            <section className="mt-7" aria-label="Productos de la factura">
              <div
                className={`${lineGridClass} pb-3 text-sm max-sm:hidden ${panelMutedClass}`}
                aria-hidden
              >
                <span>Producto</span>
                <span className="text-center">Cantidad</span>
                <span className="text-right">Total</span>
                <span />
              </div>
              {!hasItems ? (
                <p
                  className={`py-12 text-center text-[15px] ${panelRowClass} ${panelMutedClass}`}
                >
                  {canUseKits
                    ? "Busca un producto o un kit para agregarlo."
                    : "Busca un producto para agregarlo."}
                </p>
              ) : (
                <ul role="list">
                  {lines.map((line) => {
                    const stock = Number(
                      line.product.stock_local ?? line.product.stock_quantity ?? 0,
                    );
                    let usedElsewhere = 0;
                    for (const l of lines) {
                      if (l.product.id === line.product.id && l.key !== line.key) {
                        usedElsewhere += l.quantity;
                      }
                    }
                    const maxQtyThisLine = Math.max(1, stock - usedElsewhere);
                    const priced =
                      pricingByKey.get(line.key) ??
                      linePricing(line, customerWholesalePct, pricePolicy);
                    const unitCatalogGross = priced.catalogGross;
                    const unitLineGross = priced.unitFinal;
                    const priceChanged =
                      priced.lineNetAfter < priced.lineNetBefore ||
                      unitLineGross !== unitCatalogGross;
                    const lineBlocked = priced.violatesPolicy || priced.belowCost;
                    const showChargedInput =
                      canEditLinePrice || line.chargedGrossRaw !== "";
                    const showDiscountControls =
                      pricePolicy.allowBelow || line.discountMode !== "none";
                    const pricingOpen =
                      pricingOpenKey === line.key ||
                      line.discountMode !== "none" ||
                      line.chargedGrossRaw !== "";
                    return (
                      <InvoiceLine
                        key={line.key}
                        name={line.product.name}
                        quantity={line.quantity}
                        maxQuantity={maxQtyThisLine}
                        total={unitLineGross * line.quantity}
                        onQuantity={(q) => setQty(line.key, q)}
                        onRemove={() => removeLine(line.key)}
                        detail={
                          <>
                            {priceChanged ? (
                              <>
                                <span className="mr-1.5 line-through">
                                  {formatCop(unitCatalogGross)}
                                </span>
                                <span className={panelStrongClass}>
                                  {formatCop(unitLineGross)}
                                </span>
                              </>
                            ) : (
                              formatCop(unitCatalogGross)
                            )}
                            {line.product.has_vat
                              ? ` · IVA ${String(saleVatPercentLabel(line.product.has_vat) ?? 0).replace(/\.0+$/, "")}%`
                              : ""}
                          </>
                        }
                      >
                        {lineBlocked ? (
                          <p
                            role="alert"
                            className={`mt-1 text-sm ${panelErrorTextClass}`}
                          >
                            {priced.belowCost
                              ? POS_BELOW_COST_MESSAGE
                              : POS_PRICE_NOT_ALLOWED_MESSAGE}
                          </p>
                        ) : null}
                        {line.quantity >= maxQtyThisLine ? (
                          <p className={`mt-1 text-sm ${panelWarnTextClass}`}>
                            {stock < 1
                              ? "Agotado en inventario"
                              : stock === 1
                                ? "Solo hay 1 unidad en inventario"
                                : `Solo hay ${stock} unidades en inventario`}
                          </p>
                        ) : null}
                        {!showChargedInput &&
                        !showDiscountControls ? null : !pricingOpen ? (
                          <button
                            type="button"
                            onClick={() => setPricingOpenKey(line.key)}
                            className={`inline-flex min-h-9 items-center text-sm ${panelLinkClass}`}
                          >
                            {showDiscountControls
                              ? "Cambiar precio o descuento"
                              : "Cambiar precio"}
                          </button>
                        ) : (
                          <div className="mt-3 flex flex-wrap items-end gap-x-5 gap-y-3">
                            {showChargedInput ? (
                              <label className="block w-36">
                                <span className={`mb-1 block text-sm ${panelMutedClass}`}>
                                  Precio a cobrar
                                </span>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  placeholder={formatCopInputGrouping(unitCatalogGross)}
                                  value={line.chargedGrossRaw}
                                  onChange={(e) =>
                                    setLineChargedGross(
                                      line.key,
                                      sanitizeCopIntegerTyping(e.target.value),
                                    )
                                  }
                                  onBlur={() => {
                                    const n = parseCopChargedPesos(line.chargedGrossRaw);
                                    if (n > 0) {
                                      setLineChargedGross(
                                        line.key,
                                        formatCopInputGrouping(n),
                                      );
                                    }
                                  }}
                                  className={`${inputClass} !h-10 ${
                                    lineBlocked
                                      ? "!border-[var(--admin-loss)] dark:!border-[var(--admin-loss-dark)]"
                                      : ""
                                  }`}
                                  aria-invalid={lineBlocked ? true : undefined}
                                />
                              </label>
                            ) : null}
                            {showDiscountControls ? (
                              <div>
                                <span className={`mb-1 block text-sm ${panelMutedClass}`}>
                                  Descuento
                                  {line.discountMode === "amount"
                                    ? ` (máximo ${formatCop(priced.lineNetBefore)})`
                                    : ""}
                                </span>
                                <div className="flex flex-wrap gap-1.5">
                                  {(
                                    [
                                      ["none", "Ninguno"],
                                      ["percent", "%"],
                                      ["amount", "$"],
                                    ] as const
                                  ).map(([mode, label]) => (
                                    <button
                                      key={mode}
                                      type="button"
                                      onClick={() => setLineDiscountMode(line.key, mode)}
                                      aria-pressed={line.discountMode === mode}
                                      className={`${optionClass(line.discountMode === mode)} !h-10 min-w-10 !px-3 !text-sm`}
                                    >
                                      {label}
                                    </button>
                                  ))}
                                  {line.discountMode === "percent" ? (
                                    <input
                                      type="number"
                                      min={1}
                                      max={100}
                                      inputMode="numeric"
                                      aria-label="Porcentaje de descuento"
                                      placeholder="0"
                                      value={
                                        line.discountPercent > 0
                                          ? line.discountPercent
                                          : ""
                                      }
                                      onChange={(e) =>
                                        setLineDiscountPercent(
                                          line.key,
                                          Math.min(
                                            100,
                                            Math.max(
                                              0,
                                              Math.floor(Number(e.target.value) || 0),
                                            ),
                                          ),
                                        )
                                      }
                                      className={`${inputClass} !h-10 !w-20`}
                                    />
                                  ) : null}
                                  {line.discountMode === "amount" ? (
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      aria-label="Monto del descuento"
                                      placeholder="0"
                                      value={line.discountAmountRaw}
                                      onChange={(e) =>
                                        setLineDiscountAmountRaw(
                                          line.key,
                                          e.target.value.replace(/\D/g, ""),
                                        )
                                      }
                                      className={`${inputClass} !h-10 !w-28`}
                                    />
                                  ) : null}
                                </div>
                              </div>
                            ) : null}
                          </div>
                        )}
                      </InvoiceLine>
                    );
                  })}
                  {kitLines.map((line) => {
                    let usedElsewhere = 0;
                    for (const l of kitLines) {
                      if (l.kit.id === line.kit.id && l.key !== line.key) {
                        usedElsewhere += l.quantity;
                      }
                    }
                    return (
                      <InvoiceLine
                        key={line.key}
                        name={line.kit.name}
                        badge="Kit"
                        detail={
                          <>
                            {formatCop(line.kit.price_cents)}
                            {line.kit.max_stock < 6
                              ? ` · Quedan ${line.kit.max_stock}`
                              : null}
                          </>
                        }
                        quantity={line.quantity}
                        maxQuantity={Math.max(1, line.kit.max_stock - usedElsewhere)}
                        total={line.kit.price_cents * line.quantity}
                        onQuantity={(q) => setKitQty(line.key, q)}
                        onRemove={() => removeKitLine(line.key)}
                      />
                    );
                  })}
                </ul>
              )}
              {cartStockExceeded ? (
                <p className={`pb-4 text-[15px] ${panelErrorTextClass}`}>
                  {isQuotation
                    ? "Hay líneas sin inventario suficiente. Puedes guardar la cotización; al facturar se revisa el inventario."
                    : "La cantidad supera el inventario disponible. Ajusta las cantidades o quita líneas."}
                </p>
              ) : null}
            </section>
          </div>

          <div className="contents xl:sticky xl:top-20 xl:block xl:min-w-0">
            <section className="max-xl:hidden" aria-label="Total de la factura">
              <p className={`text-[15px] ${panelMutedClass}`}>{totalLabel}</p>
              <p
                className={`mt-1 whitespace-nowrap font-medium leading-none tracking-[-0.02em] ${panelStrongClass} ${
                  totalCents >= 10_000_000 ? "text-[42px]" : "text-[52px]"
                }`}
              >
                {formatCop(totalCents)}
              </p>
            </section>

            <div
              className={`space-y-1 text-sm empty:hidden max-xl:border-t max-xl:border-zinc-200 max-xl:pt-5 max-xl:dark:border-zinc-800 xl:mt-3 ${panelMutedClass}`}
            >
              {wholesaleSavingsNetCents > 0 ? (
                <p>
                  Precio de lista {formatCop(catalogNetSubtotalCents)}, menos{" "}
                  {formatCop(wholesaleSavingsNetCents)} de mayorista (
                  {customerWholesalePct}%)
                </p>
              ) : posCustomerKind === "wholesale" &&
                customerWholesalePct <= 0 &&
                lines.length > 0 ? (
                <p className={panelWarnTextClass}>
                  Este mayorista no tiene porcentaje de descuento en su ficha.
                </p>
              ) : null}
              <p>
                {vatCents > 0
                  ? `Subtotal ${formatCop(subtotalCents)}, IVA ${formatCop(vatCents)}`
                  : "Sin IVA"}
              </p>
            </div>

            {isQuotation ? (
              <p className={`mt-5 text-[15px] leading-relaxed xl:mt-7 ${panelMutedClass}`}>
                {editingQuotation
                  ? "Al guardar se actualiza la misma cotización, sin cobrar ni descontar inventario. Después puedes facturarla desde su detalle."
                  : "Se guarda como cotización, sin cobrar ni descontar inventario."}
              </p>
            ) : (
              <section className="mt-5 xl:mt-7" aria-label="Pago">
                <p className={labelClass}>Método de pago</p>
                <div className="grid grid-cols-[1fr_1.3fr_1fr_1fr] gap-1.5">
                  {PAYMENT_OPTIONS.map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setPayment(id)}
                      aria-pressed={payment === id}
                      className={`${optionClass(payment === id)} !h-[68px] flex-col gap-1.5 !px-0 !text-[13px]`}
                    >
                      <Icon
                        className={`size-5 shrink-0 ${
                          payment === id
                            ? "text-[var(--admin-coral)] dark:text-[#b79cf6]"
                            : panelMutedClass
                        }`}
                        strokeWidth={1.65}
                        aria-hidden
                      />
                      {label}
                    </button>
                  ))}
                  {canUseCredit ? (
                    <button
                      type="button"
                      onClick={() => setPayment("credit")}
                      aria-pressed={payment === "credit"}
                      className={`${optionClass(payment === "credit")} col-span-4 gap-2 !text-[13px]`}
                    >
                      <HandCoins
                        className={`size-5 shrink-0 ${
                          payment === "credit"
                            ? "text-[var(--admin-coral)] dark:text-[#b79cf6]"
                            : panelMutedClass
                        }`}
                        strokeWidth={1.65}
                        aria-hidden
                      />
                      Crédito
                    </button>
                  ) : null}
                </div>

                {payment === "cash" ? (
                  <div className="mt-6">
                    <label htmlFor="cash-given" className={labelClass}>
                      Cuánto me dieron
                    </label>
                    <input
                      id="cash-given"
                      value={cashGivenRaw}
                      onChange={(e) =>
                        setCashGivenRaw(sanitizeCopIntegerTyping(e.target.value))
                      }
                      inputMode="numeric"
                      placeholder="$ 0"
                      autoComplete="off"
                      className={`${inputClass} !h-[52px] !px-4 !text-xl font-medium`}
                    />
                    {totalCents > 0 ? (
                      <div className="mt-2 grid grid-cols-3 gap-2">
                        {[totalCents, ...cashSuggestions].map((amount, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() =>
                              setCashGivenRaw(formatCopInputGrouping(amount))
                            }
                            aria-pressed={cashGivenCents === amount}
                            className={optionClass(cashGivenCents === amount)}
                          >
                            {i === 0 ? "Exacto" : formatCop(amount)}
                          </button>
                        ))}
                      </div>
                    ) : null}
                    <p className="mt-3 flex items-baseline justify-between gap-3 text-base">
                      <span className={panelMutedClass}>
                        {cashShort ? "Falta" : "Cuánto regreso"}
                      </span>
                      <span
                        className={`font-medium ${cashShort ? panelWarnTextClass : panelStrongClass}`}
                      >
                        {cashShort
                          ? formatCop(totalCents - cashGivenCents)
                          : changeCents !== null && hasItems
                            ? formatCop(changeCents)
                            : "—"}
                      </span>
                    </p>
                  </div>
                ) : null}

                {payment === "transfer" ? (
                  <div className="mt-6">
                    <label htmlFor="transfer-ref" className={labelClass}>
                      Referencia (opcional)
                    </label>
                    <input
                      id="transfer-ref"
                      value={transferRef}
                      onChange={(e) => setTransferRef(e.target.value)}
                      className={inputClass}
                      placeholder="Ej. comprobante 12345"
                    />
                  </div>
                ) : null}

                {payment === "mixed" ? (
                  <div className="mt-6 space-y-4">
                    <div>
                      <label htmlFor="mixed-electronic" className={labelClass}>
                        Además del efectivo, pagan por
                      </label>
                      <select
                        id="mixed-electronic"
                        value={mixedElectronic}
                        onChange={(e) =>
                          setMixedElectronic(e.target.value as PosElectronicMethod)
                        }
                        className={inputClass}
                      >
                        <option value="transfer">Transferencia</option>
                        <option value="card">Datáfono</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label htmlFor="mixed-cash" className={labelClass}>
                          Efectivo
                        </label>
                        <input
                          id="mixed-cash"
                          value={mixedCashRaw}
                          onChange={(e) => setMixedCashRaw(e.target.value)}
                          inputMode="numeric"
                          placeholder="0"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor="mixed-transfer" className={labelClass}>
                          {mixedElectronic === "card" ? "Datáfono" : "Transferencia"}
                        </label>
                        <input
                          id="mixed-transfer"
                          value={mixedTransferRaw}
                          onChange={(e) => setMixedTransferRaw(e.target.value)}
                          inputMode="numeric"
                          placeholder="0"
                          className={inputClass}
                        />
                      </div>
                    </div>
                    <p
                      className={`text-sm ${
                        !mixedOk && totalCents > 0
                          ? panelWarnTextClass
                          : panelMutedClass
                      }`}
                    >
                      {totalCents > 0
                        ? `Los dos valores deben sumar ${formatCop(totalCents)}.`
                        : "Los dos valores deben sumar el total."}
                    </p>
                  </div>
                ) : null}

                {payment === "credit" ? (
                  <div className="mt-6 space-y-4">
                    {creditCustomerBlocked ? (
                      <p className={`text-[15px] ${panelWarnTextClass}`}>
                        Elige un cliente con nombre. Cliente Final no puede llevar
                        crédito.
                      </p>
                    ) : null}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label htmlFor="credit-cash" className={labelClass}>
                          Abono efectivo
                        </label>
                        <input
                          id="credit-cash"
                          value={creditCashRaw}
                          onChange={(e) => setCreditCashRaw(e.target.value)}
                          inputMode="numeric"
                          placeholder="0"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor="credit-transfer" className={labelClass}>
                          Abono transfer.
                        </label>
                        <input
                          id="credit-transfer"
                          value={creditTransferRaw}
                          onChange={(e) => setCreditTransferRaw(e.target.value)}
                          inputMode="numeric"
                          placeholder="0"
                          className={inputClass}
                        />
                      </div>
                    </div>
                    <p className="flex items-baseline justify-between gap-3 text-base">
                      <span className={panelMutedClass}>Queda debiendo</span>
                      <span className={`font-medium ${panelStrongClass}`}>
                        {formatCop(creditPendingCents)}
                      </span>
                    </p>
                    {!creditDownOk && totalCents > 0 ? (
                      <p className={`text-sm ${panelWarnTextClass}`}>
                        El abono debe ser menor al total. Si lo cubre todo, usa
                        Efectivo, Transferencia, Datáfono o Mixto.
                      </p>
                    ) : null}
                    <p className={`text-sm ${panelMutedClass}`}>
                      La venta cuenta hoy y descuenta inventario. A la caja solo entra
                      el abono.
                    </p>
                  </div>
                ) : null}
              </section>
            )}

            {/* Celular: el total y el botón quedan fijos sobre el menú. */}
            <div className="max-xl:sticky max-xl:bottom-[calc(4.3rem+env(safe-area-inset-bottom,0px))] max-xl:z-10 max-xl:order-last max-xl:-mx-4 max-xl:mt-2 max-xl:border-t max-xl:border-zinc-200 max-xl:bg-white max-xl:px-4 max-xl:py-3 md:max-xl:-mx-6 md:max-xl:px-6 lg:max-xl:bottom-0 lg:max-xl:-mx-10 lg:max-xl:px-10 max-xl:dark:border-zinc-800 max-xl:dark:bg-zinc-950 xl:mt-6">
              <p className="mb-2 flex items-baseline justify-between gap-3 xl:hidden">
                <span className={`text-[15px] ${panelMutedClass}`}>{totalLabel}</span>
                <span className={`text-[26px] font-medium leading-none ${panelStrongClass}`}>
                  {formatCop(totalCents)}
                </span>
              </p>
              <ConfirmInvoiceButton
                disabled={!canSubmit}
                label={confirmLabel}
                onConfirmIntent={() => {
                  confirmTapAtRef.current = Date.now();
                }}
              />
              {blockedReason ? (
                <p
                  role="status"
                  className={`mt-2 text-center text-sm ${panelMutedClass}`}
                >
                  {blockedReason}
                </p>
              ) : null}
            </div>

            {editingQuotation ? null : (
              <div className="mt-5 xl:mt-4">
                <button
                  type="button"
                  onClick={() => {
                    setDocumentKind(isQuotation ? "sale" : "quotation");
                    if (!isQuotation && payment === "credit") setPayment("cash");
                  }}
                  className={`${panelSecondaryBtnClass} w-full gap-2`}
                >
                  {isQuotation ? null : (
                    <FileText
                      className={`size-[18px] shrink-0 ${panelMutedClass}`}
                      strokeWidth={1.65}
                      aria-hidden
                    />
                  )}
                  {isQuotation ? "Volver a venta" : "Hacer una cotización"}
                </button>
                {isQuotation ? null : (
                  <p className={`mt-2 text-center text-sm ${panelMutedClass}`}>
                    Para dar el precio sin cobrar ni descontar inventario.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </form>

      {quickModalOpen
        ? createPortal(
            <AdminPortalRoot>
              <>
                <button
                  type="button"
                  className="fixed inset-0 z-[100] bg-zinc-950/30 lg:left-64 dark:bg-black/50"
                  aria-label="Cerrar"
                  onClick={closeQuickCustomerModal}
                />
                <div className="pointer-events-none fixed inset-x-0 bottom-0 top-14 z-[101] flex items-center justify-center p-4 sm:top-16 sm:p-6 lg:left-64">
                  <div
                    className="pointer-events-auto relative w-full max-w-md rounded-xl border border-zinc-200 bg-white p-6 shadow-lg shadow-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-900 dark:shadow-black/40"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="quick-customer-title"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <h2
                        id="quick-customer-title"
                        className={`text-xl font-medium ${panelStrongClass}`}
                      >
                        Nuevo cliente rápido
                      </h2>
                      <button
                        type="button"
                        onClick={closeQuickCustomerModal}
                        className={`${stepBtnClass} -mr-2 -mt-1.5`}
                        aria-label="Cerrar"
                      >
                        <X className="size-5" strokeWidth={1.65} aria-hidden />
                      </button>
                    </div>
                    <p className={`mt-1 text-[15px] ${panelMutedClass}`}>
                      Nombre y cédula para facturar ya. La factura en curso no se
                      pierde.
                    </p>
                    <form onSubmit={submitQuickCustomer} className="mt-5 space-y-4">
                      {quickError ? (
                        <p role="alert" className={`text-[15px] ${panelErrorTextClass}`}>
                          {quickError}
                        </p>
                      ) : null}
                      <div>
                        <label htmlFor="quick-customer-name" className={labelClass}>
                          Nombre (obligatorio)
                        </label>
                        <input
                          ref={quickNameInputRef}
                          id="quick-customer-name"
                          value={quickName}
                          onChange={(e) => setQuickName(e.target.value)}
                          className={inputClass}
                          placeholder="Nombre del cliente"
                          autoComplete="name"
                        />
                      </div>
                      <div>
                        <label htmlFor="quick-customer-doc" className={labelClass}>
                          Cédula / documento
                        </label>
                        <input
                          id="quick-customer-doc"
                          value={quickDocument}
                          onChange={(e) => setQuickDocument(e.target.value)}
                          className={inputClass}
                          placeholder="Ej. 12.345.678"
                          autoComplete="off"
                        />
                      </div>
                      <div className="flex flex-row items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={closeQuickCustomerModal}
                          className={`${panelSecondaryBtnClass} px-4`}
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          disabled={quickPending}
                          className={`${panelPrimaryBtnClass} h-11 !text-[15px]`}
                        >
                          {quickPending ? "Guardando…" : "Crear y usar"}
                        </button>
                      </div>
                      <p className="text-center text-[15px]">
                        <Link
                          href="/admin/customers/new?return=%2Fadmin%2Fventas%2Fnueva"
                          className={panelLinkClass}
                          onClick={closeQuickCustomerModal}
                        >
                          Ficha completa con direcciones y más datos
                        </Link>
                      </p>
                    </form>
                  </div>
                </div>
              </>
            </AdminPortalRoot>,
            document.body,
          )
        : null}
    </div>
  );
}
