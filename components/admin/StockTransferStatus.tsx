import { StatusDot } from "@/components/admin/StatusDot";
import {
  stockTransferStatusLabel,
  type StockTransferStatus as Status,
} from "@/lib/stock-transfers";

const TONE = {
  in_transit: "amber",
  received: "green",
  cancelled: "gray",
} as const;

export function StockTransferStatus({ status }: { status: Status }) {
  return (
    <StatusDot tone={TONE[status]}>{stockTransferStatusLabel(status)}</StatusDot>
  );
}
