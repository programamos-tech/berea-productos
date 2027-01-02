import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountDebtList } from "@/components/admin/AccountDebtList";
import { AccountReceiptForm } from "@/components/admin/AccountReceiptForm";
import { AdminAuthShell } from "@/components/admin/AdminAuthShell";
import { CopyValueButton } from "@/components/admin/CopyValueButton";
import { accountIsBlocked, loadAccountDebts, requireBillingViewer } from "@/lib/account-billing";
import { todayYmdInReportStore } from "@/lib/admin-report-range";
import {
  panelErrorTextClass,
  panelMutedClass,
  panelPrimaryBtnClass,
  panelRowClass,
  panelStrongClass,
} from "@/lib/panel-styles";
import { BEREA_PAYMENT } from "@/lib/platform-billing";

export const dynamic = "force-dynamic";

const METHODS = [
  { label: "Llave", value: BEREA_PAYMENT.key },
  { label: `Cuenta de ahorros ${BEREA_PAYMENT.bank}`, value: BEREA_PAYMENT.account },
];

/** Cómo pagar y dónde subir el comprobante. Sirve con la cuenta bloqueada o antes de eso. */
export default async function AdminPagarPage() {
  const [viewer, all] = await Promise.all([requireBillingViewer(), loadAccountDebts()]);
  if (!viewer.canPay) redirect("/admin");
  const debts = all.filter((debt) => !debt.inReview);

  if (debts.length === 0) {
    return (
      <AdminAuthShell>
        <div className="text-center">
          <h1 className="text-2xl font-medium">
            {all.length > 0 ? "Recibimos tu comprobante" : "Estás al día"}
          </h1>
          <p className={`mt-3 text-body ${panelMutedClass}`}>
            {all.length > 0
              ? "Tu sistema está activo. Gracias por tu pago."
              : "No tienes pagos pendientes."}
          </p>
          <Link href="/admin" className={`${panelPrimaryBtnClass} mt-7 h-12 w-full`}>
            Entrar al sistema
          </Link>
        </div>
      </AdminAuthShell>
    );
  }

  const rejected = debts.find((debt) => debt.rejectReason)?.rejectReason;
  const blocked = accountIsBlocked(debts);
  return (
    <AdminAuthShell>
      <div>
        <h1 className="text-center text-2xl font-medium">Paga tu soporte</h1>
        {rejected ? (
          <p role="alert" className={`mt-3 text-center text-body ${panelErrorTextClass}`}>
            El comprobante anterior no se aceptó: {rejected}
          </p>
        ) : null}
        <div className="mt-6">
          <AccountDebtList debts={debts} today={todayYmdInReportStore()} />
        </div>

        <h2 className={`mt-9 text-heading font-medium ${panelStrongClass}`}>1. Transfiere</h2>
        <p className={`mt-0.5 text-body ${panelMutedClass}`}>A cualquiera de las dos:</p>
        <ul className="mt-3">
          {METHODS.map(({ label, value }) => (
            <li
              key={label}
              className={`flex items-center justify-between gap-4 py-3 ${panelRowClass}`}
            >
              <span className={`text-caption ${panelMutedClass}`}>
                {label}
                <span className={`block select-all text-heading font-medium tabular-nums ${panelStrongClass}`}>
                  {value}
                </span>
              </span>
              <CopyValueButton value={value} label={label} />
            </li>
          ))}
        </ul>

        <h2 className={`mt-8 text-heading font-medium ${panelStrongClass}`}>
          2. Sube el comprobante
        </h2>
        <AccountReceiptForm blocked={blocked} />
        {blocked ? null : (
          <p className="mt-4 text-center">
            <Link href="/admin" className={`inline-flex min-h-11 items-center text-body ${panelMutedClass}`}>
              Volver al sistema
            </Link>
          </p>
        )}
      </div>
    </AdminAuthShell>
  );
}
