import { StatusDot } from "@/components/admin/StatusDot";

/** Un kit se vende si está publicado y el stock alcanza para armar al menos uno. */
export function KitStatus({
  published,
  buildable,
}: {
  published: boolean;
  /** Cuántos se pueden armar con el stock de la sucursal. */
  buildable: number;
}) {
  if (!published) return <StatusDot tone="gray">Borrador</StatusDot>;
  if (buildable < 1) return <StatusDot tone="red">No alcanza</StatusDot>;
  return <StatusDot tone="green">A la venta</StatusDot>;
}
