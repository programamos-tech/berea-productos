import Link from "next/link";
import { Eye, Mail, Pencil, ShoppingBag } from "lucide-react";

type Props = {
  customerId: string;
  lastOrderId: string | null;
  email: string;
};

const actionBtnClass =
  "inline-flex size-9 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-coral)] dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100";

/** Hueco del mismo ancho: los íconos quedan en columna aunque falte uno. */
const emptySlot = <span className="size-9" aria-hidden />;

const actionIconClass = "size-[18px] shrink-0";

export function CustomerRowActions({
  customerId,
  lastOrderId,
  email,
}: Props) {
  return (
    <div className="flex justify-end">
      <Link
        href={`/admin/customers/${customerId}`}
        prefetch={false}
        className={actionBtnClass}
        title="Ver cliente"
        aria-label="Ver ficha del cliente"
      >
        <Eye className={actionIconClass} strokeWidth={1.65} aria-hidden />
      </Link>
      <Link
        href={`/admin/customers/${customerId}/edit`}
        prefetch={false}
        className={actionBtnClass}
        title="Editar cliente"
        aria-label="Editar cliente"
      >
        <Pencil className={actionIconClass} strokeWidth={1.65} aria-hidden />
      </Link>
      {lastOrderId ? (
        <Link
          href={`/admin/orders/${lastOrderId}`}
          prefetch={false}
          className={actionBtnClass}
          title="Última compra"
          aria-label="Ver última compra"
        >
          <ShoppingBag
            className={actionIconClass}
            strokeWidth={1.65}
            aria-hidden
          />
        </Link>
      ) : (
        emptySlot
      )}
      {email ? (
        <a
          href={`mailto:${email}`}
          className={actionBtnClass}
          title="Enviar correo"
          aria-label="Enviar correo"
        >
          <Mail className={actionIconClass} strokeWidth={1.65} aria-hidden />
        </a>
      ) : (
        emptySlot
      )}
    </div>
  );
}
