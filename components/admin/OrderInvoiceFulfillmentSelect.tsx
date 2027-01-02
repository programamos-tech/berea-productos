"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { updateAdminOrderFulfillment } from "@/app/actions/admin/order-fulfillment";
import {
  STATUS_DOT_CLASS,
  type StatusDotTone,
} from "@/components/admin/StatusDot";
import { panelInputClass } from "@/lib/panel-styles";
import {
  ADMIN_FULFILLMENT_OPTIONS,
  isOrderFulfillmentStatus,
  type OrderFulfillmentStatus,
} from "@/lib/order-fulfillment";

const FULFILLMENT_TONE: Partial<Record<OrderFulfillmentStatus, StatusDotTone>> = {
  awaiting_payment: "amber",
  preparing: "amber",
  shipped: "gray",
  completed: "green",
};

export function OrderInvoiceFulfillmentSelect({
  orderId,
  currentStatus,
}: {
  orderId: string;
  currentStatus: string | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const resolved: OrderFulfillmentStatus =
    currentStatus && isOrderFulfillmentStatus(currentStatus)
      ? currentStatus
      : "preparing";
  const [value, setValue] = useState(resolved);

  useEffect(() => {
    setValue(resolved);
  }, [resolved]);

  return (
    <div className="relative">
    <span
      className={`pointer-events-none absolute left-3.5 top-1/2 size-[7px] -translate-y-1/2 rounded-full ${STATUS_DOT_CLASS[FULFILLMENT_TONE[value] ?? "gray"]}`}
      aria-hidden
    />
    <select
      aria-label="Estado del envío"
      disabled={pending}
      value={value}
      onChange={(e) => {
        const v = e.target.value;
        if (!isOrderFulfillmentStatus(v)) return;
        setValue(v);
        startTransition(async () => {
          const res = await updateAdminOrderFulfillment(orderId, v);
          if (!res.ok) {
            setValue(resolved);
            return;
          }
          router.refresh();
        });
      }}
      className={`${panelInputClass} !pl-8`}
    >
      {ADMIN_FULFILLMENT_OPTIONS.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
    </div>
  );
}
