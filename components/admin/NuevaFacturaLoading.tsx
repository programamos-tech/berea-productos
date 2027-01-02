import { AdminModuleHeader } from "@/components/admin/AdminModuleHeader";

const blockClass =
  "animate-pulse rounded-lg bg-zinc-100 motion-reduce:animate-none dark:bg-zinc-900";

/** Skeleton mientras carga el formulario de nueva factura (POS). */
export function NuevaFacturaLoading() {
  return (
    <div role="status" aria-live="polite">
      <div className="mb-2 min-h-9" />
      <AdminModuleHeader title="Nueva factura" />
      <span className="sr-only">Cargando formulario de factura…</span>
      <div className="mt-4 grid gap-8 xl:grid-cols-[minmax(0,1fr)_23rem] xl:gap-x-12">
        <div>
          <div className={`h-[52px] ${blockClass}`} />
          <div className={`mt-8 h-40 ${blockClass}`} />
        </div>
        <div>
          <div className={`h-16 w-56 ${blockClass}`} />
          <div className={`mt-8 h-24 ${blockClass}`} />
          <div className={`mt-6 h-[52px] ${blockClass}`} />
        </div>
      </div>
    </div>
  );
}
