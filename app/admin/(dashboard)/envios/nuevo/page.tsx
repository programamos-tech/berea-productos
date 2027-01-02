import {
  NewShippingMunicipalityForm,
  NewShippingMunicipalityHeader,
} from "@/components/admin/StoreShippingForms";
import { AdminNewPageShell } from "@/components/admin/AdminNewPageShell";
import { storeShippingAdminErrorMessage } from "@/lib/store-shipping";

export const dynamic = "force-dynamic";

export default async function AdminNuevoEnvioPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const errCode = typeof sp.envios_error === "string" ? sp.envios_error : undefined;
  const errMsg = storeShippingAdminErrorMessage(errCode);

  return (
    <AdminNewPageShell>
      <NewShippingMunicipalityHeader />
      {errMsg ? (
        <p
          className="mb-6 text-[15px] text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)]"
          role="alert"
        >
          {errMsg}
        </p>
      ) : null}
      <NewShippingMunicipalityForm />
    </AdminNewPageShell>
  );
}
