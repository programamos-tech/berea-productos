import {
  parseDisabledAccountModules,
  type AccountModuleId,
} from "@/lib/admin-account-modules";
import { addCalendarDaysReport, todayYmdInReportStore } from "@/lib/admin-report-range";
import { toOperatorAccountRow, type OperatorAccountRow } from "@/lib/operator-accounts";
import {
  CHARGE_LEAD_DAYS,
  chargeStatus,
  type BillingContact,
  type ChargeMethod,
  type PlatformCharge,
  type PlatformPlan,
  type ReceiptStatus,
} from "@/lib/platform-billing";
import type { PlatformService } from "@/lib/platform-operator-actions";
import { parseTenantBrand } from "@/lib/tenant-brand";

/** Lecturas de la administración de Berea. Todas reciben el cliente ya autorizado. */

export type PlatformAccount = OperatorAccountRow & {
  contact: BillingContact;
  sales30d: number;
  salesTotal30d: number;
  activeUsers: number;
  lastSignInAt: string | null;
  plan: PlatformPlan | null;
  disabledModules: AccountModuleId[];
};

export type PlatformUser = {
  id: string;
  tenantId: string;
  accountName: string;
  name: string;
  login: string;
  jobRole: string;
  active: boolean;
  lastSignInAt: string | null;
};

export type PlatformEvent = {
  id: string;
  tenantId: string;
  summary: string;
  actor: string;
  createdAt: string;
};

export type SupportPriority = "normal" | "high";
export type SupportStatus = "open" | "waiting" | "done";

export type SupportTicket = {
  id: string;
  tenantId: string;
  title: string;
  detail: string | null;
  contactName: string | null;
  priority: SupportPriority;
  status: SupportStatus;
  createdAt: string;
  closedAt: string | null;
  notes: { id: string; body: string; author: string; createdAt: string }[];
};

function fail(what: string, error: { message: string } | null): void {
  if (error) throw new Error(`[plataforma] ${what}: ${error.message}`);
}

type PlanRow = {
  tenant_id: string;
  amount_cents: number;
  billing_day: number;
  first_period: string;
  auto_reminders: boolean;
  paused: boolean;
  block_after_days: number | null;
};

function toPlan(row: PlanRow): PlatformPlan {
  return {
    amountCents: Number(row.amount_cents),
    billingDay: Number(row.billing_day),
    firstMonth: String(row.first_period).slice(0, 7),
    autoReminders: row.auto_reminders,
    paused: row.paused,
    blockAfterDays: row.block_after_days,
  };
}

export async function fetchPlatformAccounts(
  service: PlatformService,
): Promise<PlatformAccount[]> {
  const [tenants, plans, activity] = await Promise.all([
    service
      .from("tenants")
      .select("id, slug, name, status, account_holder_name, account_holder_email, brand, disabled_modules")
      .eq("kind", "customer"),
    service.from("platform_plans").select("*"),
    service.rpc("platform_account_activity"),
  ]);
  fail("cuentas", tenants.error);
  fail("mensualidades", plans.error);
  fail("actividad", activity.error);

  const planByTenant = new Map(
    ((plans.data ?? []) as PlanRow[]).map((row) => [row.tenant_id, toPlan(row)]),
  );
  const activityByTenant = new Map(
    (
      (activity.data ?? []) as {
        tenant_id: string;
        sales_30d: number;
        sales_total_30d: number;
        last_sale_at: string | null;
        active_users: number;
        last_sign_in_at: string | null;
      }[]
    ).map((row) => [row.tenant_id, row]),
  );

  return (tenants.data ?? [])
    .map((tenant) => {
      const use = activityByTenant.get(tenant.id as string);
      const row = toOperatorAccountRow({
        ...(tenant as Parameters<typeof toOperatorAccountRow>[0]),
        lastSaleAt: use?.last_sale_at ?? null,
      });
      const brand = parseTenantBrand(tenant.brand);
      return {
        ...row,
        contact: {
          tenantId: row.id,
          tradeName: row.tradeName,
          holderName: row.holderName,
          phone: brand.whatsapp || brand.phone || null,
          email: row.email,
        },
        sales30d: Number(use?.sales_30d ?? 0),
        salesTotal30d: Number(use?.sales_total_30d ?? 0),
        activeUsers: Number(use?.active_users ?? 0),
        lastSignInAt: use?.last_sign_in_at ?? null,
        plan: planByTenant.get(row.id) ?? null,
        disabledModules: parseDisabledAccountModules(tenant.disabled_modules),
      };
    })
    .sort(
      (a, b) =>
        Number(a.sandbox) - Number(b.sandbox) || a.tradeName.localeCompare(b.tradeName, "es"),
    );
}

/** Crea los cobros que ya toca mostrar. Repetirlo no duplica nada. */
export async function ensurePlatformCharges(
  service: PlatformService,
  today: string = todayYmdInReportStore(),
): Promise<void> {
  const { error } = await service.rpc("ensure_platform_charges", {
    p_until: addCalendarDaysReport(today, CHARGE_LEAD_DAYS),
  });
  fail("crear cobros", error);
}

export async function fetchPlatformCharges(
  service: PlatformService,
  today: string,
  filter: { tenantId?: string } = {},
): Promise<PlatformCharge[]> {
  let query = service
    .from("platform_charges")
    .select(
      "id, tenant_id, period, amount_cents, due_date, paid_on, payment_method, payment_note, voided_at, void_reason, platform_reminders(channel, created_at), platform_receipts(id, status, created_at, reject_reason)",
    )
    .order("due_date", { ascending: false })
    .limit(1000);
  if (filter.tenantId) query = query.eq("tenant_id", filter.tenantId);
  const { data, error } = await query;
  fail("cobros", error);

  return (data ?? []).map((row) => {
    const reminders = (row.platform_reminders ?? []) as {
      channel: "email" | "whatsapp";
      created_at: string;
    }[];
    const last = reminders.reduce<(typeof reminders)[number] | null>(
      (latest, item) => (!latest || item.created_at > latest.created_at ? item : latest),
      null,
    );
    const receipt = row.platform_receipts as unknown as {
      id: string;
      status: ReceiptStatus;
      created_at: string;
      reject_reason: string | null;
    } | null;
    return {
      id: String(row.id),
      tenantId: String(row.tenant_id),
      month: String(row.period).slice(0, 7),
      amountCents: Number(row.amount_cents),
      dueDate: String(row.due_date),
      status: chargeStatus(
        {
          paid_on: row.paid_on as string | null,
          voided_at: row.voided_at as string | null,
          due_date: String(row.due_date),
        },
        today,
        receipt?.status ?? null,
      ),
      paidOn: (row.paid_on as string | null) ?? null,
      method: (row.payment_method as ChargeMethod | null) ?? null,
      note: (row.payment_note as string | null) ?? null,
      voidReason: (row.void_reason as string | null) ?? null,
      receipt: receipt
        ? {
            id: receipt.id,
            status: receipt.status,
            createdAt: receipt.created_at,
            rejectReason: receipt.reject_reason,
          }
        : null,
      lastReminder: last ? { channel: last.channel, at: last.created_at } : null,
    };
  });
}

export async function fetchSupportTickets(
  service: PlatformService,
  filter: { tenantId?: string } = {},
): Promise<SupportTicket[]> {
  let query = service
    .from("support_tickets")
    .select(
      "id, tenant_id, title, detail, contact_name, priority, status, created_at, closed_at, support_notes(id, body, created_at, profiles(display_name))",
    )
    .order("created_at", { ascending: false })
    .limit(500);
  if (filter.tenantId) query = query.eq("tenant_id", filter.tenantId);
  const { data, error } = await query;
  fail("soportes", error);

  return (data ?? []).map((row) => ({
    id: String(row.id),
    tenantId: String(row.tenant_id),
    title: String(row.title),
    detail: (row.detail as string | null) ?? null,
    contactName: (row.contact_name as string | null) ?? null,
    priority: row.priority as SupportPriority,
    status: row.status as SupportStatus,
    createdAt: String(row.created_at),
    closedAt: (row.closed_at as string | null) ?? null,
    notes: (
      (row.support_notes ?? []) as unknown as {
        id: string;
        body: string;
        created_at: string;
        profiles: { display_name: string | null } | null;
      }[]
    )
      .map((note) => ({
        id: note.id,
        body: note.body,
        author: note.profiles?.display_name?.trim() || "Berea",
        createdAt: note.created_at,
      }))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  }));
}

/** Personas de todas las cuentas, agrupadas por negocio. */
export async function fetchPlatformUsers(service: PlatformService): Promise<PlatformUser[]> {
  const [accounts, profiles, signIns] = await Promise.all([
    fetchPlatformAccounts(service),
    service
      .from("profiles")
      .select("id, tenant_id, display_name, login_username, public_email, job_role, is_active")
      .eq("is_platform_operator", false)
      .limit(2000),
    service.auth.admin.listUsers({ perPage: 1000 }),
  ]);
  fail("usuarios", profiles.error);
  // Sin esto solo falta la columna de último ingreso.
  if (signIns.error) console.error("[plataforma] ingresos:", signIns.error.message);
  const authById = new Map(
    (signIns.data?.users ?? []).map((user) => [user.id, user] as const),
  );
  const nameById = new Map(accounts.map((account) => [account.id, account.tradeName]));
  const orderById = new Map(accounts.map((account, index) => [account.id, index]));

  return (profiles.data ?? [])
    .filter((row) => nameById.has(String(row.tenant_id)))
    .map((row) => {
      const auth = authById.get(String(row.id));
      return {
        id: String(row.id),
        tenantId: String(row.tenant_id),
        accountName: nameById.get(String(row.tenant_id)) ?? "",
        name: row.display_name?.trim() || row.login_username?.trim() || "Sin nombre",
        login: auth?.email || row.public_email?.trim() || row.login_username?.trim() || "",
        jobRole: String(row.job_role ?? ""),
        active: row.is_active !== false,
        lastSignInAt: auth?.last_sign_in_at ?? null,
      };
    })
    .sort(
      (a, b) =>
        (orderById.get(a.tenantId) ?? 0) - (orderById.get(b.tenantId) ?? 0) ||
        a.name.localeCompare(b.name, "es"),
    );
}

export async function fetchPlatformEvents(service: PlatformService): Promise<PlatformEvent[]> {
  const { data, error } = await service
    .from("platform_events")
    .select("id, tenant_id, summary, created_at, profiles(display_name)")
    .order("created_at", { ascending: false })
    .limit(300);
  fail("historial", error);
  return (data ?? []).map((row) => ({
    id: String(row.id),
    tenantId: String(row.tenant_id),
    summary: String(row.summary),
    actor:
      (row.profiles as unknown as { display_name: string | null } | null)?.display_name?.trim() ||
      "Berea",
    createdAt: String(row.created_at),
  }));
}

/** Números del menú: pagos vencidos, comprobantes por confirmar y soportes sin resolver. */
export async function fetchPlatformCounts(
  service: PlatformService,
  today: string,
): Promise<{ payments: number; tickets: number }> {
  const [unpaid, tickets] = await Promise.all([
    service
      .from("platform_charges")
      .select("due_date, platform_receipts(status)")
      .is("paid_on", null)
      .is("voided_at", null)
      .limit(1000),
    service
      .from("support_tickets")
      .select("id", { count: "exact", head: true })
      .neq("status", "done"),
  ]);
  // Un pago por atender: está vencido o ya trae comprobante por confirmar.
  const payments = (unpaid.data ?? []).filter(
    (row) =>
      String(row.due_date) < today ||
      (row.platform_receipts as unknown as { status: string } | null)?.status === "pending",
  ).length;
  return { payments, tickets: tickets.count ?? 0 };
}
