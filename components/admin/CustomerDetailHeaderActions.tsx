"use client";

import Link from "next/link";
import { CustomerDeleteConfirmForm } from "@/components/admin/CustomerDeleteConfirmForm";

type Props = {
  customerId: string;
  customerName: string;
};

export function CustomerDetailHeaderActions({
  customerId,
  customerName,
}: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link
        href={`/admin/customers/${customerId}/edit`}
        className="inline-flex h-11 items-center justify-center rounded-lg border border-zinc-300 bg-white px-4 text-[15px] font-medium text-zinc-900 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-transparent dark:text-zinc-100 dark:hover:bg-zinc-800"
      >
        Editar
      </Link>
      <CustomerDeleteConfirmForm
        customerId={customerId}
        customerName={customerName}
        variant="header"
        className="inline-flex shrink-0"
      />
    </div>
  );
}
