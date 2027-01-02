import {
  NewCouponForm,
  NewCouponHeader,
} from "@/components/admin/StoreCouponForms";
import { AdminNewPageShell } from "@/components/admin/AdminNewPageShell";
import { storeCouponAdminErrorMessage } from "@/lib/store-coupons";

export const dynamic = "force-dynamic";

export default async function AdminNuevoCuponPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const couponError =
    typeof sp.coupon_error === "string" ? sp.coupon_error : undefined;
  const errMsg = storeCouponAdminErrorMessage(couponError);

  return (
    <AdminNewPageShell>
      <NewCouponHeader />
      {errMsg ? (
        <p
          className="mb-6 text-[15px] text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)]"
          role="alert"
        >
          {errMsg}
        </p>
      ) : null}
      <NewCouponForm />
    </AdminNewPageShell>
  );
}
