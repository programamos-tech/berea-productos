import { StatusDot, type StatusDotTone } from "@/components/admin/StatusDot";

const STATUS: Record<string, { tone: StatusDotTone; label: string }> = {
  sent: { tone: "amber", label: "Por llegar" },
  receiving: { tone: "amber", label: "Llegó una parte" },
  received: { tone: "green", label: "Recibida" },
};

/** Si la mercancía de la orden ya llegó. */
export function SupplierReceiptStatus({
  status,
  cancelled,
}: {
  status: string;
  cancelled: boolean;
}) {
  const { tone, label } = cancelled
    ? { tone: "red" as const, label: "Anulada" }
    : (STATUS[status] ?? STATUS.sent);
  return <StatusDot tone={tone}>{label}</StatusDot>;
}
