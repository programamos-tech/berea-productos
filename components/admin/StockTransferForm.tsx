"use client";

import { Trash2 } from "lucide-react";
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
} from "react";
import { sendStockTransfer } from "@/app/actions/admin/stock-transfers";
import { QuantityStepper } from "@/components/admin/QuantityStepper";
import { TransferRoute } from "@/components/admin/StockTransfersTable";
import {
  panelErrorTextClass,
  panelInputClass,
  panelLabelClass,
  panelMutedClass,
  panelPrimaryBtnClass,
  panelRowClass,
  panelStrongClass,
  panelTextareaClass,
  panelWarnTextClass,
} from "@/lib/panel-styles";
import { STOCK_TRANSFER_MAX_LINES } from "@/lib/stock-transfers";
import { useDismiss } from "@/lib/use-dismiss";

type BranchOption = { id: string; name: string };

type Line = {
  id: string;
  name: string;
  reference: string | null;
  quantity: number | null;
  available: number;
};

type SearchHit = {
  id: string;
  name: string;
  reference: string | null;
  stock_local: number;
};

type Props = {
  branches: BranchOption[];
  initialFromId: string;
  initialLine?: Line | null;
  /** Aviso si el producto con el que se abrió no se puede trasladar. */
  notice?: string | null;
};

function newSubmissionId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `transfer-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

const lineOk = (line: Line) =>
  line.quantity !== null &&
  line.quantity >= 1 &&
  line.quantity <= line.available;

const headingClass = `text-heading font-medium ${panelStrongClass}`;

export function StockTransferForm({
  branches,
  initialFromId,
  initialLine = null,
  notice = null,
}: Props) {
  const [state, dispatch, pending] = useActionState(sendStockTransfer, {
    error: null,
    attempt: 0,
  });
  // Cada intento fallido gasta su identificador de envío: el siguiente lleva otro.
  const [submission, setSubmission] = useState({
    attempt: 0,
    id: newSubmissionId(),
  });
  if (submission.attempt !== state.attempt) {
    setSubmission({ attempt: state.attempt, id: newSubmissionId() });
  }

  const [fromId, setFromId] = useState(initialFromId);
  const [toId, setToId] = useState(
    branches.find((branch) => branch.id !== initialFromId)?.id ?? "",
  );
  const [lines, setLines] = useState<Line[]>(initialLine ? [initialLine] : []);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<{ key: string; hits: SearchHit[] | null }>({
    key: "",
    hits: [],
  });
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  useDismiss(searchRef, open, setOpen);

  const q = query.trim();
  const searchKey = `${fromId}|${q}`;
  const searching = result.key !== searchKey;
  const hits = searching ? [] : (result.hits ?? []);

  useEffect(() => {
    if (!q || !fromId) return;
    const key = `${fromId}|${q}`;
    const controller = new AbortController();
    const handle = window.setTimeout(() => {
      fetch(
        `/api/admin/products-search?q=${encodeURIComponent(q)}&branch=${encodeURIComponent(fromId)}`,
        { signal: controller.signal },
      )
        .then((response) => {
          if (!response.ok) throw new Error(String(response.status));
          return response.json();
        })
        .then((body: { products?: SearchHit[] }) =>
          setResult({
            key,
            // Primero lo que se puede trasladar.
            hits: [...(body.products ?? [])].sort(
              (a, b) => Number(b.stock_local > 0) - Number(a.stock_local > 0),
            ),
          }),
        )
        .catch(() => {
          if (!controller.signal.aborted) setResult({ key, hits: null });
        });
    }, 220);
    return () => {
      window.clearTimeout(handle);
      controller.abort();
    };
  }, [fromId, q]);

  const fromName = branches.find((branch) => branch.id === fromId)?.name ?? "";
  const toName = branches.find((branch) => branch.id === toId)?.name ?? "";
  const units = lines.reduce((sum, line) => sum + (line.quantity ?? 0), 0);
  const full = lines.length >= STOCK_TRANSFER_MAX_LINES;
  const canSubmit =
    Boolean(fromId && toId && fromId !== toId) &&
    lines.length > 0 &&
    lines.every(lineOk);

  const isAdded = (hit: SearchHit) => lines.some((line) => line.id === hit.id);
  const canAdd = (hit: SearchHit) =>
    hit.stock_local >= 1 && !isAdded(hit) && !full;

  function changeFrom(nextFrom: string) {
    if (
      lines.length > 0 &&
      !window.confirm(
        "Si cambias la sucursal de origen, se quitan los productos que ya agregaste. ¿Cambiarla?",
      )
    ) {
      return;
    }
    setFromId(nextFrom);
    setLines([]);
    setQuery("");
    if (toId === nextFrom) {
      setToId(branches.find((branch) => branch.id !== nextFrom)?.id ?? "");
    }
  }

  function addHit(hit: SearchHit) {
    if (!canAdd(hit)) return;
    setLines((current) => [
      ...current,
      {
        id: hit.id,
        name: hit.name,
        reference: hit.reference,
        quantity: 1,
        available: hit.stock_local,
      },
    ]);
    setQuery("");
    setOpen(false);
    searchInputRef.current?.focus();
  }

  return (
    <form
      className={`grid pt-6 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start lg:gap-10 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-14 ${panelRowClass}`}
      onSubmit={(event) => {
        event.preventDefault();
        if (!canSubmit || pending) return;
        const data = new FormData(event.currentTarget);
        startTransition(() => dispatch(data));
      }}
    >
      <input type="hidden" name="submission_id" value={submission.id} />
      <input
        type="hidden"
        name="items_json"
        value={JSON.stringify(
          lines.map((line) => ({
            product_id: line.id,
            quantity: line.quantity ?? 0,
          })),
        )}
      />

      <div className="min-w-0">
        <section className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={panelLabelClass} htmlFor="traslado-desde">
              Sale de
            </label>
            <select
              id="traslado-desde"
              name="from_branch_id"
              value={fromId}
              onChange={(event) => changeFrom(event.target.value)}
              className={panelInputClass}
            >
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={panelLabelClass} htmlFor="traslado-hacia">
              Llega a
            </label>
            <select
              id="traslado-hacia"
              name="to_branch_id"
              value={toId}
              onChange={(event) => setToId(event.target.value)}
              className={panelInputClass}
            >
              {branches
                .filter((branch) => branch.id !== fromId)
                .map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name}
                  </option>
                ))}
            </select>
          </div>
        </section>

        <section className={`mt-6 pt-6 ${panelRowClass}`}>
          <h2 className={headingClass}>Productos</h2>
          <div ref={searchRef} className="relative mt-3">
            <label htmlFor="traslado-buscar" className="sr-only">
              Buscar producto
            </label>
            <input
              ref={searchInputRef}
              id="traslado-buscar"
              value={query}
              onFocus={() => setOpen(true)}
              onChange={(event) => {
                setQuery(event.target.value);
                setOpen(true);
              }}
              onKeyDown={(event) => {
                if (event.key !== "Enter") return;
                // Enter (o el lector de códigos) agrega el producto; nunca envía el traslado.
                event.preventDefault();
                const exact = hits.find(
                  (hit) => hit.reference?.trim().toLowerCase() === q.toLowerCase(),
                );
                const only = hits.length === 1 ? hits[0] : undefined;
                const pick = exact ?? only;
                if (pick) addHit(pick);
              }}
              disabled={full}
              placeholder="Agregar por nombre o referencia"
              autoComplete="off"
              className={panelInputClass}
            />
            {open && q ? (
              <div className="admin-panel-scroll absolute inset-x-0 top-full z-20 mt-1.5 max-h-80 overflow-y-auto rounded-lg border border-zinc-200 bg-white px-4 shadow-lg shadow-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-950 dark:shadow-black/40">
                {searching ? (
                  <p className={`py-4 text-body ${panelMutedClass}`}>Buscando…</p>
                ) : result.hits === null ? (
                  <p role="alert" className={`py-4 text-body ${panelErrorTextClass}`}>
                    No se pudo buscar. Revisa la conexión e inténtalo otra vez.
                  </p>
                ) : hits.length === 0 ? (
                  <p className={`py-4 text-body ${panelMutedClass}`}>
                    No hay productos con «{q}».
                  </p>
                ) : (
                  <ul role="list">
                    {hits.map((hit) => (
                      <li
                        key={hit.id}
                        className={`first:border-t-0 ${panelRowClass}`}
                      >
                        <button
                          type="button"
                          disabled={!canAdd(hit)}
                          onClick={() => addHit(hit)}
                          className="flex min-h-14 w-full items-center justify-between gap-4 py-2.5 text-left disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <span className="min-w-0">
                            <span
                              className={`block text-body font-medium ${panelStrongClass}`}
                            >
                              {hit.name}
                            </span>
                            {hit.reference ? (
                              <span
                                className={`block text-caption ${panelMutedClass}`}
                              >
                                {hit.reference}
                              </span>
                            ) : null}
                          </span>
                          <span
                            className={`shrink-0 text-body tabular-nums ${panelMutedClass}`}
                          >
                            {isAdded(hit)
                              ? "Agregado"
                              : hit.stock_local < 1
                                ? "Sin stock"
                                : `Hay ${hit.stock_local}`}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}
          </div>
          {full ? (
            <p className={`mt-2 text-caption ${panelWarnTextClass}`}>
              Un traslado lleva hasta {STOCK_TRANSFER_MAX_LINES} productos. Envía
              este y crea otro con el resto.
            </p>
          ) : null}
          {notice && lines.length === 0 ? (
            <p role="status" className={`mt-3 text-body ${panelWarnTextClass}`}>
              {notice}
            </p>
          ) : null}

          {lines.length === 0 ? (
            <p className={`py-10 text-center text-body ${panelMutedClass}`}>
              Busca y agrega lo que sale de {fromName}.
            </p>
          ) : (
            <ul role="list" className="mt-3">
              {lines.map((line) => (
                <li
                  key={line.id}
                  className={`flex flex-wrap items-center justify-end gap-x-3 gap-y-2 py-3 first:border-t-0 ${panelRowClass}`}
                >
                  <div className="min-w-0 flex-1 basis-56">
                    <p
                      className={`break-words text-body font-medium ${panelStrongClass}`}
                    >
                      {line.name}
                    </p>
                    <p
                      className={`text-caption ${
                        (line.quantity ?? 0) > line.available
                          ? panelErrorTextClass
                          : panelMutedClass
                      }`}
                    >
                      {line.reference ? `${line.reference} · ` : ""}
                      {(line.quantity ?? 0) > line.available
                        ? `Solo hay ${line.available}`
                        : `Hay ${line.available}`}
                    </p>
                  </div>
                  <QuantityStepper
                    value={line.quantity}
                    min={1}
                    max={line.available}
                    label={line.name}
                    onChange={(quantity) =>
                      setLines((current) =>
                        current.map((item) =>
                          item.id === line.id ? { ...item, quantity } : item,
                        ),
                      )
                    }
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setLines((current) =>
                        current.filter((item) => item.id !== line.id),
                      )
                    }
                    className="-mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                    aria-label={`Quitar ${line.name}`}
                  >
                    <Trash2 className="size-4" strokeWidth={1.75} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <aside
        className={`min-w-0 pt-6 lg:sticky lg:top-24 lg:border-t-0 lg:pt-0 ${panelRowClass}`}
      >
        <p className={`text-body ${panelMutedClass}`}>
          <TransferRoute from={fromName} to={toName} />
        </p>
        <p
          className={`mt-1 text-title font-medium tabular-nums ${panelStrongClass}`}
        >
          {units} {units === 1 ? "unidad" : "unidades"}
        </p>
        <p className={`mt-1 text-body ${panelMutedClass}`}>
          {lines.length === 1 ? "1 producto" : `${lines.length} productos`}
        </p>

        <div className="mt-5">
          <label htmlFor="traslado-nota" className={panelLabelClass}>
            Nota
          </label>
          <textarea
            id="traslado-nota"
            name="notes"
            maxLength={500}
            rows={2}
            placeholder="Opcional"
            className={`${panelTextareaClass} resize-y`}
          />
        </div>

        {state.error ? (
          <p role="alert" className={`mt-4 text-body ${panelErrorTextClass}`}>
            {state.error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={!canSubmit || pending}
          className={`${panelPrimaryBtnClass} mt-5 h-12 w-full`}
        >
          {pending ? "Enviando…" : "Enviar traslado"}
        </button>
        <p className={`mt-3 text-caption ${panelMutedClass}`}>
          Salen de {fromName} al enviar y entran en {toName} cuando confirmen que
          llegaron.
        </p>
      </aside>
    </form>
  );
}
