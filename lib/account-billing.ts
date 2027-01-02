import { cache } from "react";
import { redirect } from "next/navigation";
import { todayYmdInReportStore } from "@/lib/admin-report-range";
import { withTimeout } from "@/lib/async-timeout";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** Lo que una cuenta le debe a Berea, visto desde el panel del cliente. */

/** Bucket privado de los comprobantes. */
export const ACCOUNT_RECEIPTS_BUCKET = "platform-receipts";

export type AccountDebt = {
  /** `YYYY-MM`. */
  month: string;
  /** Nulo para quien no administra la cuenta. */
  amountCents: number | null;
  dueDate: string;
  /** Día en que se bloquea el sistema. Nulo: no se bloquea. */
  blocksOn: string | null;
  /** Ya subió comprobante y Berea no lo ha rechazado. */
  inReview: boolean;
  rejectReason: string | null;
};

/**
 * Meses sin pagar de la cuenta con sesión, del más viejo al más nuevo. Si la base falla
 * devuelve vacío: un error nuestro nunca debe dejar a un negocio sin vender.
 */
export const loadAccountDebts = cache(async (): Promise<AccountDebt[]> => {
  const supabase = await createSupabaseServerClient();
  const result = await withTimeout(
    Promise.resolve(supabase.rpc("account_billing_state")),
    4_000,
  );
  if (!result || result.error) {
    console.error("[panel] mensualidad:", result?.error?.message ?? "timeout");
    return [];
  }
  return (
    (result.data ?? []) as {
      period: string;
      amount_cents: number | null;
      due_date: string;
      blocks_on: string | null;
      in_review: boolean;
      reject_reason: string | null;
    }[]
  ).map((row) => ({
    month: row.period.slice(0, 7),
    amountCents: row.amount_cents === null ? null : Number(row.amount_cents),
    dueDate: row.due_date,
    blocksOn: row.blocks_on,
    inReview: row.in_review,
    rejectReason: row.reject_reason,
  }));
});

export function accountIsBlocked(
  debts: AccountDebt[],
  today: string = todayYmdInReportStore(),
): boolean {
  return debts.some((debt) => !debt.inReview && debt.blocksOn !== null && debt.blocksOn <= today);
}

/**
 * Quién abre las páginas de pago. No usa `loadAdminPermissions`, que manda a esas mismas
 * páginas cuando la cuenta está bloqueada.
 */
export async function loadBillingViewer(): Promise<{
  userId: string;
  tenantId: string;
  canPay: boolean;
} | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("tenant_id, job_role, is_active, is_platform_operator, tenants(status)")
    .eq("id", user.id)
    .maybeSingle();
  const tenant = profile?.tenants as unknown as { status?: string } | null;
  if (!profile?.is_active || profile.is_platform_operator || tenant?.status === "suspended") {
    return null;
  }
  return {
    userId: user.id,
    tenantId: String(profile.tenant_id),
    canPay: profile.job_role === "owner" || profile.job_role === "admin",
  };
}

/** La misma lectura para páginas: quien no corresponde vuelve a la entrada del panel. */
export async function requireBillingViewer() {
  const viewer = await loadBillingViewer();
  if (!viewer) redirect("/admin");
  return viewer;
}
