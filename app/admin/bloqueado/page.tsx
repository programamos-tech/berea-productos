import Link from "next/link";
import { redirect } from "next/navigation";
import { signOutAdmin } from "@/app/actions/admin/auth";
import { AccountDebtList } from "@/components/admin/AccountDebtList";
import { AdminAuthShell } from "@/components/admin/AdminAuthShell";
import { accountIsBlocked, loadAccountDebts, requireBillingViewer } from "@/lib/account-billing";
import { todayYmdInReportStore } from "@/lib/admin-report-range";
import { panelPrimaryBtnClass, panelSecondaryBtnClass } from "@/lib/panel-styles";
import { ACCOUNT_PAY_PATH } from "@/lib/platform-billing";

export const dynamic = "force-dynamic";

/** La cuenta no pagó a tiempo. Quien la administra puede pagar y reactivarla desde aquí. */
export default async function AdminBloqueadoPage() {
  const [viewer, debts] = await Promise.all([requireBillingViewer(), loadAccountDebts()]);
  const today = todayYmdInReportStore();
  if (!accountIsBlocked(debts, today)) redirect("/admin");

  return (
    <AdminAuthShell>
      <div className="text-center">
        <h1 className="text-2xl font-medium">El soporte del servidor no se ha pagado</h1>
        <p className="mt-3 text-body text-zinc-500 dark:text-zinc-400">
          {viewer.canPay
            ? "Por eso el sistema está bloqueado. Tu información está guardada y vuelves a entrar apenas subas el comprobante."
            : "Por eso el sistema está bloqueado. Pídele a quien administra el negocio que entre con su usuario y haga el pago."}
        </p>
        {viewer.canPay ? (
          <>
            <div className="mt-7">
              <AccountDebtList debts={debts.filter((debt) => !debt.inReview)} today={today} />
            </div>
            <Link href={ACCOUNT_PAY_PATH} className={`${panelPrimaryBtnClass} mt-7 h-12 w-full`}>
              Pagar ahora
            </Link>
          </>
        ) : null}
        <form action={signOutAdmin} className={viewer.canPay ? "mt-3" : "mt-7"}>
          <button type="submit" className={`${panelSecondaryBtnClass} w-full`}>
            Cerrar sesión
          </button>
        </form>
      </div>
    </AdminAuthShell>
  );
}
