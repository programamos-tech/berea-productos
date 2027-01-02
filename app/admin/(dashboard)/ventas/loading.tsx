import { AdminModuleHeader } from "@/components/admin/AdminModuleHeader";
import { VentasTableSkeleton } from "@/components/admin/VentasPageBody";

/** Loading de ruta: evita pantalla negra al navegar a Ventas. */
export default function AdminVentasLoading() {
  return (
    <div className="flex w-full min-w-0 flex-col gap-3 pb-8">
      <AdminModuleHeader
        compactOnPhone
        title="Ventas"
        subtitle="Facturas de mostrador y pedidos en línea"
      />
      <VentasTableSkeleton />
    </div>
  );
}
