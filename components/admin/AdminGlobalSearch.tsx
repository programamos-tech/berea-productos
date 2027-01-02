"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { StatusDot, type StatusDotTone } from "@/components/admin/StatusDot";
import { LOW_STOCK_MAX } from "@/lib/admin-low-stock-notifications";
import { formatCop } from "@/lib/money";
import { unitPriceGrossCents } from "@/lib/product-vat-price";
import {
  formatVentaFecha,
  isPosQuotation,
  ventaEstadoBadge,
  ventaFormaPagoLabel,
} from "@/lib/ventas-sales";

type ProductHit = {
  id: string;
  name: string;
  reference: string | null;
  price_cents: number;
  has_vat?: boolean | null;
  vat_percent?: number | null;
  stock_quantity?: number | null;
  stock_local?: number | null;
};

type CustomerHit = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  document_id: string | null;
};

type OrderHit = {
  id: string;
  invoiceRef: string;
  customer_name: string;
  total_cents: number;
  created_at: string;
  status: string;
  wompi_reference: string | null;
  checkout_payment_method?: string | null;
};

const orderTone: Record<string, StatusDotTone> = {
  paid: "green",
  pending: "amber",
  cancelled: "red",
  failed: "red",
  quotation: "gray",
};

function ProductStock({ units }: { units: number }) {
  if (units <= 0) return <StatusDot tone="red">Sin stock</StatusDot>;
  return (
    <StatusDot tone={units <= LOW_STOCK_MAX ? "amber" : "green"}>
      {units.toLocaleString("es-CO")} en stock
    </StatusDot>
  );
}

function HitSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="border-t border-zinc-200 py-2 first:border-t-0 dark:border-zinc-800">
      <h2 className="px-3 py-2 text-caption text-zinc-500 md:px-4 dark:text-zinc-400">
        {title}
      </h2>
      <ul>{children}</ul>
    </section>
  );
}

/**
 * Una fila de resultado. En computador y tablet reparte los datos en columnas
 * a todo el ancho; en celular, `detail` baja junto a `meta`.
 */
function HitRow({
  href,
  onSelect,
  title,
  meta,
  detail,
  status,
  amount,
}: {
  href: string;
  onSelect: () => void;
  title: ReactNode;
  meta: ReactNode;
  detail?: string | null;
  status?: ReactNode;
  amount?: ReactNode;
}) {
  return (
    <li>
      <Link
        href={href}
        onClick={onSelect}
        className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 rounded-lg px-3 py-2.5 text-body outline-none transition-colors hover:bg-[var(--admin-coral-mist)] focus-visible:bg-[var(--admin-coral-mist)] md:grid-cols-[minmax(0,1fr)_10rem_8rem_7rem] md:px-4 dark:hover:bg-zinc-800/90 dark:focus-visible:bg-zinc-800/90"
      >
        <span className={`min-w-0 ${detail ? "" : "md:col-span-2"}`}>
          <span className="block truncate font-medium text-zinc-900 dark:text-zinc-100">
            {title}
          </span>
          <span className="mt-0.5 block truncate text-caption text-zinc-500 dark:text-zinc-400">
            {meta}
            {detail ? <span className="md:hidden"> · {detail}</span> : null}
          </span>
        </span>
        {detail ? (
          <span className="hidden truncate text-zinc-600 md:block dark:text-zinc-400">
            {detail}
          </span>
        ) : null}
        <span className="flex flex-col-reverse items-end gap-0.5 md:contents">
          <span className="text-zinc-600 max-md:text-caption dark:text-zinc-400">
            {status}
          </span>
          <span className="tabular-nums md:text-right">{amount}</span>
        </span>
      </Link>
    </li>
  );
}

const amountClass = "font-medium text-zinc-900 dark:text-zinc-100";

function IconSearch({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      className={className}
      aria-hidden
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

function IconX({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      className={className}
      aria-hidden
    >
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

/** Buscador del navbar del backoffice (`AdminTopBar`). No confundir con la tienda (`StoreSearch`). */

/**
 * Panel de resultados. Se ancla al `header` fijo (no al campo) para ocupar todo
 * el ancho de la barra, con los mismos márgenes laterales que el contenido.
 */
const liquidPanelClass =
  "absolute inset-x-4 top-[calc(100%+8px)] z-[100] max-h-[min(65dvh,600px)] md:inset-x-6 lg:inset-x-10 overflow-y-auto overscroll-contain rounded-lg border border-zinc-200 bg-white shadow-lg shadow-zinc-950/10 dark:border-zinc-700 dark:bg-zinc-900 dark:shadow-black/40";

export function AdminGlobalSearch() {
  const [q, setQ] = useState("");
  const [panelOpen, setPanelOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState<ProductHit[]>([]);
  const [customers, setCustomers] = useState<CustomerHit[]>([]);
  const [orders, setOrders] = useState<OrderHit[]>([]);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const runSearch = useCallback(async (term: string) => {
    const t = term.trim();
    if (t.length < 1) {
      setProducts([]);
      setCustomers([]);
      setOrders([]);
      setFetchError(null);
      setLoading(false);
      return;
    }
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    setLoading(true);
    setFetchError(null);
    try {
      const res = await fetch(
        `/api/admin/global-search?q=${encodeURIComponent(t)}`,
        { signal: ac.signal },
      );
      const json = (await res.json()) as {
        products?: ProductHit[];
        customers?: CustomerHit[];
        orders?: OrderHit[];
        error?: string;
      };
      if (!res.ok) {
        setFetchError(json.error ?? "Error al buscar");
        setProducts([]);
        setCustomers([]);
        setOrders([]);
        return;
      }
      setProducts(json.products ?? []);
      setCustomers(json.customers ?? []);
      setOrders(json.orders ?? []);
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setFetchError("No se pudo completar la búsqueda.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!panelOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (rootRef.current?.contains(e.target as Node)) return;
      setPanelOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [panelOpen]);

  useEffect(() => {
    if (!panelOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPanelOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panelOpen]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (q.trim().length < 1) {
      setProducts([]);
      setCustomers([]);
      setOrders([]);
      setFetchError(null);
      setLoading(false);
      return;
    }
    debounceRef.current = setTimeout(() => {
      void runSearch(q);
    }, 280);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [q, runSearch]);

  const hasResults =
    products.length > 0 || customers.length > 0 || orders.length > 0;
  const showPanel = panelOpen && q.trim().length > 0;
  const showEmpty =
    showPanel && !loading && !fetchError && !hasResults;

  const closePanel = () => {
    setPanelOpen(false);
  };

  return (
    <div ref={rootRef} className="w-full min-w-0 max-w-full">
      <label htmlFor="admin-global-search" className="sr-only">
        Buscar clientes, facturas y productos
      </label>
      <div className="relative min-w-0 max-w-full" role="search">
        <IconSearch className="pointer-events-none absolute left-0 top-1/2 size-5 -translate-y-1/2 text-zinc-500 dark:text-zinc-400" />
        <input
          ref={inputRef}
          id="admin-global-search"
          type="text"
          role="searchbox"
          enterKeyHint="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => setPanelOpen(true)}
          autoComplete="off"
          placeholder="Buscar producto, cliente o factura"
          className={`box-border h-11 w-full min-w-0 text-ellipsis border-0 border-b border-transparent bg-transparent pl-8 ${q.trim() ? "pr-10" : "pr-0"} text-field text-zinc-900 transition-colors placeholder:text-zinc-500 focus:border-[var(--admin-coral)] focus:outline-none dark:text-zinc-100 dark:placeholder:text-zinc-400`}
        />
        {q.trim() ? (
          <button
            type="button"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            aria-label="Limpiar búsqueda"
            onClick={() => {
              setQ("");
              setProducts([]);
              setCustomers([]);
              setOrders([]);
              setFetchError(null);
              inputRef.current?.focus();
            }}
          >
            <IconX className="size-4" />
          </button>
        ) : null}
      </div>

      {showPanel ? (
        <div
          className={liquidPanelClass}
          role="region"
          aria-label="Resultados de búsqueda"
        >
          {fetchError ? (
            <p className="px-4 py-6 text-center text-body text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)]">
              {fetchError}
            </p>
          ) : null}

          {loading ? (
            <div className="flex justify-center py-8">
              <div className="size-7 animate-spin rounded-full border-2 border-[color-mix(in_srgb,var(--admin-coral)_35%,transparent)] border-t-[var(--admin-coral-deep)] dark:border-zinc-600 dark:border-t-zinc-300" />
            </div>
          ) : null}

          {showEmpty ? (
            <p className="px-4 py-8 text-center text-body text-zinc-700 dark:text-zinc-300">
              No hay coincidencias. Prueba con otro término o n.º de factura.
            </p>
          ) : null}

          {!loading && !fetchError && hasResults ? (
            <div className="px-1.5">
              {products.length > 0 ? (
                <HitSection title="Inventario">
                  {products.map((p) => (
                    <HitRow
                      key={p.id}
                      href={`/admin/products/${p.id}`}
                      onSelect={closePanel}
                      title={p.name}
                      meta={
                        p.reference?.trim()
                          ? `Ref. ${p.reference.trim()}`
                          : "Sin referencia"
                      }
                      status={
                        <ProductStock
                          units={Number(p.stock_local ?? p.stock_quantity ?? 0)}
                        />
                      }
                      amount={
                        <span className={amountClass}>
                          {formatCop(
                            unitPriceGrossCents(
                              Number(p.price_cents ?? 0),
                              p.has_vat,
                              p.vat_percent,
                            ),
                          )}
                        </span>
                      }
                    />
                  ))}
                </HitSection>
              ) : null}

              {customers.length > 0 ? (
                <HitSection title="Clientes">
                  {customers.map((c) => (
                    <HitRow
                      key={c.id}
                      href={`/admin/customers/${c.id}`}
                      onSelect={closePanel}
                      title={c.name}
                      meta={c.email || c.document_id || "Sin correo"}
                      detail={c.phone}
                    />
                  ))}
                </HitSection>
              ) : null}

              {orders.length > 0 ? (
                <HitSection title="Facturas">
                  {orders.map((o) => (
                    <HitRow
                      key={o.id}
                      href={`/admin/orders/${o.id}`}
                      onSelect={closePanel}
                      title={o.customer_name}
                      meta={`#${o.invoiceRef} · ${formatVentaFecha(o.created_at)}`}
                      detail={
                        isPosQuotation(o.wompi_reference)
                          ? "Sin pago"
                          : ventaFormaPagoLabel(o.wompi_reference, {
                              checkoutPaymentMethod: o.checkout_payment_method,
                            })
                      }
                      status={
                        <StatusDot tone={orderTone[o.status] ?? "gray"}>
                          {ventaEstadoBadge(o.status).label}
                        </StatusDot>
                      }
                      amount={
                        <span
                          className={
                            o.status === "cancelled"
                              ? "text-zinc-500 line-through dark:text-zinc-400"
                              : amountClass
                          }
                        >
                          {formatCop(Number(o.total_cents ?? 0))}
                        </span>
                      }
                    />
                  ))}
                </HitSection>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
