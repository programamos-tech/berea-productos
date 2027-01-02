const blockClass =
  "animate-pulse rounded-md bg-zinc-100 motion-reduce:animate-none dark:bg-zinc-900";

/** Se ve al cambiar de módulo mientras llega la página: un título y una lista. */
export default function AdminDashboardRouteLoading() {
  return (
    <div role="status" aria-live="polite" className="pb-8">
      <span className="sr-only">Cargando…</span>
      <div className={`h-9 w-44 max-w-[60%] ${blockClass}`} />
      <div className={`mt-3 h-4 w-72 max-w-[80%] ${blockClass}`} />
      <div className={`mt-8 h-11 w-full ${blockClass}`} />
      <div className="mt-6">
        {[46, 34, 52, 40, 30].map((width) => (
          <div
            key={width}
            className="flex items-center justify-between gap-8 border-t border-zinc-200 py-6 dark:border-zinc-800"
          >
            <div className={`h-4 ${blockClass}`} style={{ width: `${width}%` }} />
            <div className={`h-4 w-20 shrink-0 ${blockClass}`} />
          </div>
        ))}
      </div>
    </div>
  );
}
