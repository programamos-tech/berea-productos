import { StatusDot, type StatusDotTone } from "@/components/admin/StatusDot";
import type { OrderCreditUiStatus } from "@/lib/order-credit";

const STATUS: Record<OrderCreditUiStatus, { tone: StatusDotTone; label: string }> = {
  pending: { tone: "amber", label: "Pendiente" },
  paid: { tone: "green", label: "Pagada" },
  cancelled: { tone: "red", label: "Anulada" },
};

export function CreditStatus({ status }: { status: OrderCreditUiStatus }) {
  const { tone, label } = STATUS[status];
  return <StatusDot tone={tone}>{label}</StatusDot>;
}

/** Cuánto de la factura ya está cubierto. */
export function CreditProgress({
  paidCents,
  totalCents,
}: {
  paidCents: number;
  totalCents: number;
}) {
  const pct =
    totalCents > 0 ? Math.min(100, Math.max(0, (paidCents / totalCents) * 100)) : 0;
  return (
    <span
      aria-hidden
      className="block h-1.5 overflow-hidden rounded-full bg-[var(--admin-coral-mist)] dark:bg-zinc-800"
    >
      <span
        className="block h-full rounded-full bg-[var(--admin-coral)]"
        style={{ width: `${pct}%` }}
      />
    </span>
  );
}
