"use client";

import { ExpenseCancelButton } from "@/components/admin/ExpenseCancelButton";

type Props = {
  expenseId: string;
  conceptLabel: string;
  isCancelled: boolean;
  canCancel: boolean;
};

export function ExpenseDetailHeaderActions({
  expenseId,
  conceptLabel,
  isCancelled,
  canCancel,
}: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ExpenseCancelButton
        expenseId={expenseId}
        conceptLabel={conceptLabel}
        isCancelled={isCancelled}
        canCancel={canCancel}
        variant="button"
      />
    </div>
  );
}
