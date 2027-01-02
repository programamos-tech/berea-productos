import { panelSectionTitleClass } from "@/lib/panel-styles";
import Link from "next/link";
import { formatCop } from "@/lib/money";
import type {
  ReportTopClient,
  ReportTopProduct,
} from "@/lib/admin-report-tops";


function RankBadge({ n }: { n: number }) {
  return (
    <span className="w-4 shrink-0 text-[15px] text-zinc-500 dark:text-zinc-400">{n}</span>
  );
}

export function ReportTopsCards({
  clients,
  products,
  periodHint,
}: {
  clients: ReportTopClient[];
  products: ReportTopProduct[];
  periodHint: string;
}) {
  return (
    <div className="grid min-h-0 grid-cols-1 gap-8 sm:grid-cols-2 sm:gap-10">
      <section className="flex min-h-0 min-w-0 flex-col">
        <div className="shrink-0">
          <h2 className={panelSectionTitleClass}>Mejores clientes</h2>
          <p className="mt-0.5 hidden text-sm text-zinc-500 sm:block">{periodHint}</p>
        </div>
        {clients.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-500">Sin ventas en este periodo.</p>
        ) : (
          <ol className="mt-3 ">
            {clients.map((c, i) => {
              const body = (
                <>
                  <RankBadge n={i + 1} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] text-zinc-900 dark:text-zinc-100">
                      {c.name}
                    </span>
                    <span className="mt-0.5 block text-sm text-zinc-500">
                      <span className="tabular-nums">{c.orderCount}</span> venta
                      {c.orderCount === 1 ? "" : "s"}
                      {" · "}
                      <span className="tabular-nums font-medium text-zinc-700 dark:text-zinc-300">
                        {formatCop(c.totalCents)}
                      </span>
                    </span>
                  </span>
                </>
              );
              return (
                <li key={c.key}>
                  {c.customerId ? (
                    <Link
                      href={`/admin/customers/${c.customerId}`}
                      prefetch={false}
                      className="flex items-start gap-2.5 border-t border-zinc-200 py-3 dark:border-zinc-800 transition hover:bg-zinc-100/80 dark:hover:bg-zinc-900/60"
                    >
                      {body}
                    </Link>
                  ) : (
                    <div className="flex items-start gap-2.5 border-t border-zinc-200 py-3 dark:border-zinc-800">{body}</div>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section className="flex min-h-0 min-w-0 flex-col">
        <div className="shrink-0">
          <h2 className={panelSectionTitleClass}>Más vendidos</h2>
          <p className="mt-0.5 hidden text-sm text-zinc-500 sm:block">{periodHint}</p>
        </div>
        {products.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-500">Sin productos vendidos aún.</p>
        ) : (
          <ol className="mt-3 ">
            {products.map((p, i) => {
              const body = (
                <>
                  <RankBadge n={i + 1} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] text-zinc-900 dark:text-zinc-100">
                      {p.name}
                    </span>
                    <span className="mt-0.5 block text-sm text-zinc-500">
                      <span className="tabular-nums">{p.quantity}</span> u.
                      {" · "}
                      <span className="tabular-nums font-medium text-zinc-700 dark:text-zinc-300">
                        {formatCop(p.totalCents)}
                      </span>
                    </span>
                  </span>
                </>
              );
              return (
                <li key={p.key}>
                  {p.productId ? (
                    <Link
                      href={`/admin/products/${p.productId}`}
                      prefetch={false}
                      className="flex items-start gap-2.5 border-t border-zinc-200 py-3 dark:border-zinc-800 transition hover:bg-zinc-100/80 dark:hover:bg-zinc-900/60"
                    >
                      {body}
                    </Link>
                  ) : (
                    <div className="flex items-start gap-2.5 border-t border-zinc-200 py-3 dark:border-zinc-800">{body}</div>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}

export function ReportTopsCardsSkeleton() {
  return (
    <div className="grid min-h-0 grid-cols-1 gap-8 sm:grid-cols-2 sm:gap-10" role="status">
      <div className="h-40 animate-pulse rounded-xl bg-zinc-100/40 dark:bg-zinc-900/40" />
      <div className="h-40 animate-pulse rounded-xl bg-zinc-100/40 dark:bg-zinc-900/40" />
      <span className="sr-only">Cargando tops…</span>
    </div>
  );
}
