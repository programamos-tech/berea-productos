import { accountHolderLabel } from "@/lib/platform-operator";
import { formatStoreDateTime } from "@/lib/store-datetime-format";
import { adminAccountChrome, parseTenantBrand } from "@/lib/tenant-brand";

export type TenantAccountStatus = "active" | "trial" | "suspended";

export type OperatorAccountRow = {
  id: string;
  slug: string;
  logoSrc: string;
  plateColor: string;
  logoFullColor: boolean;
  holderName: string;
  tradeName: string;
  email: string | null;
  phone: string | null;
  status: TenantAccountStatus;
  lastSaleAt: string | null;
  lastSaleLabel: string;
  canEnter: boolean;
  sandbox: boolean;
};

export function parseTenantAccountStatus(raw: unknown): TenantAccountStatus {
  if (raw === "trial" || raw === "suspended") return raw;
  return "active";
}

export function toOperatorAccountRow(row: {
  id: string;
  slug: string;
  name: string;
  status: unknown;
  account_holder_name: string | null;
  account_holder_email: string | null;
  brand: unknown;
  lastSaleAt?: string | null;
}): OperatorAccountRow {
  const chrome = adminAccountChrome({
    slug: row.slug,
    name: row.name,
    brand: row.brand,
  });
  const brand = parseTenantBrand(row.brand);
  const status = parseTenantAccountStatus(row.status);
  const lastSaleAt = row.lastSaleAt ?? null;
  const sandbox =
    row.slug === "berea-tech" ||
    Boolean(
      row.brand &&
        typeof row.brand === "object" &&
        (row.brand as { sandbox?: unknown }).sandbox === true,
    );
  return {
    id: row.id,
    slug: row.slug,
    logoSrc: chrome.logoSrc,
    plateColor: chrome.plateColor,
    logoFullColor: chrome.logoFullColor,
    holderName: accountHolderLabel(row.account_holder_name),
    tradeName: chrome.name,
    email: row.account_holder_email?.trim() || null,
    phone: brand.phone || null,
    status,
    lastSaleAt,
    lastSaleLabel: lastSaleAt
      ? formatStoreDateTime(lastSaleAt, {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : "—",
    canEnter: status === "active" || status === "trial",
    sandbox,
  };
}
