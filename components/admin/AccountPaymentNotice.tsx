import Link from "next/link";
import { STATUS_DOT_CLASS } from "@/components/admin/StatusDot";
import { loadAccountDebts } from "@/lib/account-billing";
import { prettyReportDayLabel, todayYmdInReportStore } from "@/lib/admin-report-range";
import { panelLinkClass, panelMutedClass } from "@/lib/panel-styles";
import { ACCOUNT_PAY_PATH } from "@/lib/platform-billing";

/** Aviso de una línea para quien administra la cuenta, desde 5 días antes del vencimiento. */
export async function AccountPaymentNotice() {
  const debt = (await loadAccountDebts()).find((item) => !item.inReview);
  if (!debt) return null;
  const today = todayYmdInReportStore();
  const overdue = debt.dueDate < today;
  const when =
    debt.dueDate === today
      ? "vence hoy"
      : `${overdue ? "venció" : "vence"} el ${prettyReportDayLabel(debt.dueDate)}`;
  return (
    <p
      role="status"
      className={`mb-4 flex items-baseline gap-2 text-caption print:hidden ${panelMutedClass}`}
    >
      <span
        className={`size-[7px] shrink-0 -translate-y-px rounded-full ${STATUS_DOT_CLASS[overdue ? "red" : "amber"]}`}
        aria-hidden
      />
      <span>
        El soporte del servidor {when}.
        {overdue && debt.blocksOn
          ? ` Si no alcanzas a pagar, el sistema entra en pausa el ${prettyReportDayLabel(debt.blocksOn)}.`
          : ""}{" "}
        <Link href={ACCOUNT_PAY_PATH} className={`font-medium ${panelLinkClass}`}>
          Pagar
        </Link>
      </span>
    </p>
  );
}
