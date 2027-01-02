import Link from "next/link";

const btnClass =
  "inline-flex h-11 items-center justify-center rounded-lg border border-zinc-300 px-4 text-[15px] font-medium dark:border-zinc-700";

/** Pie de listado: rango visible y botones Anterior / Siguiente. */
export function AdminPagination({
  page,
  pageSize,
  total,
  buildHref,
}: {
  page: number;
  pageSize: number;
  total: number;
  buildHref: (page: number) => string;
}) {
  if (total <= 0) return null;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  const step = (label: string, target: number, enabled: boolean) =>
    enabled ? (
      <Link
        href={buildHref(target)}
        className={`${btnClass} text-zinc-900 transition-colors hover:bg-zinc-50 dark:text-zinc-100 dark:hover:bg-zinc-800`}
      >
        {label}
      </Link>
    ) : (
      <span
        aria-disabled="true"
        className={`${btnClass} cursor-not-allowed text-zinc-500 opacity-60 dark:text-zinc-400`}
      >
        {label}
      </span>
    );

  return (
    <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
      <p className="text-[15px] text-zinc-500 dark:text-zinc-400">
        {from.toLocaleString("es-CO")} a {to.toLocaleString("es-CO")} de{" "}
        {total.toLocaleString("es-CO")}
      </p>
      {totalPages > 1 ? (
        <nav
          className="flex gap-2"
          aria-label={`Página ${page} de ${totalPages}`}
        >
          {step("Anterior", page - 1, page > 1)}
          {step("Siguiente", page + 1, page < totalPages)}
        </nav>
      ) : null}
    </div>
  );
}
