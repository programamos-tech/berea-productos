"use server";

import {
  accountModuleById,
  isAccountModuleId,
  parseDisabledAccountModules,
  withModuleDisabled,
} from "@/lib/admin-account-modules";
import { loadAdminPermissions } from "@/lib/load-admin-permissions";
import {
  clearActingTenantCookie,
  setActingTenantCookie,
} from "@/lib/platform-operator-server";
import { isActingTenantId } from "@/lib/platform-operator";
import { logPlatformEvent, requirePlatformOperator } from "@/lib/platform-operator-actions";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function enterCustomerAccount(formData: FormData) {
  const perm = await loadAdminPermissions();
  if (!perm?.isPlatformOperator) redirect("/admin/login");
  const tenantId = String(formData.get("tenant_id") ?? "").trim();
  if (!isActingTenantId(tenantId)) redirect("/admin/cuentas");

  let service: ReturnType<typeof createSupabaseServiceClient>;
  try {
    service = createSupabaseServiceClient();
  } catch {
    redirect("/admin/cuentas");
  }

  const { data: tenant } = await service
    .from("tenants")
    .select("id")
    .eq("id", tenantId)
    .eq("kind", "customer")
    .in("status", ["active", "trial"])
    .maybeSingle();

  if (!tenant?.id) redirect("/admin/cuentas");

  await setActingTenantCookie(tenant.id as string);
  revalidatePath("/admin", "layout");
  redirect("/admin");
}

export async function leaveCustomerAccount() {
  const perm = await loadAdminPermissions();
  if (!perm?.isPlatformOperator) redirect("/admin");
  await clearActingTenantCookie();
  revalidatePath("/admin", "layout");
  redirect("/admin/cuentas");
}

export async function setTenantAccountModuleAction(
  tenantId: string,
  moduleId: string,
  enabled: boolean,
): Promise<{ ok: boolean }> {
  const { session, service } = await requirePlatformOperator();
  if (!isActingTenantId(tenantId) || !isAccountModuleId(moduleId)) return { ok: false };

  const { data: tenant } = await service
    .from("tenants")
    .select("id, disabled_modules")
    .eq("id", tenantId)
    .eq("kind", "customer")
    .maybeSingle();
  if (!tenant?.id) return { ok: false };

  const { error } = await service
    .from("tenants")
    .update({
      disabled_modules: withModuleDisabled(
        parseDisabledAccountModules(tenant.disabled_modules),
        moduleId,
        enabled,
      ),
    })
    .eq("id", tenant.id);
  if (error) {
    console.error("[cuentas] disabled_modules:", error.message);
    return { ok: false };
  }
  await logPlatformEvent(service, {
    tenantId,
    actorId: session.userId,
    summary: `${enabled ? "Encendió" : "Apagó"} el módulo ${accountModuleById(moduleId)?.label ?? moduleId}`,
  });
  revalidatePath("/admin", "layout");
  return { ok: true };
}

/** Suspende la cuenta (nadie de su equipo entra) o la vuelve a activar. */
export async function setTenantSuspendedAction(
  tenantId: string,
  suspended: boolean,
): Promise<{ ok: boolean }> {
  const { session, service } = await requirePlatformOperator();
  if (!isActingTenantId(tenantId)) return { ok: false };
  const { data, error } = await service
    .from("tenants")
    .update({ status: suspended ? "suspended" : "active" })
    .eq("id", tenantId)
    .eq("kind", "customer")
    .select("id")
    .maybeSingle();
  if (error || !data) return { ok: false };
  await logPlatformEvent(service, {
    tenantId,
    actorId: session.userId,
    summary: suspended ? "Suspendió la cuenta" : "Activó la cuenta",
  });
  revalidatePath("/admin", "layout");
  return { ok: true };
}

/** Apaga o enciende a una persona del equipo de una cuenta. */
export async function setTenantUserActiveAction(
  tenantId: string,
  profileId: string,
  active: boolean,
): Promise<{ ok: boolean }> {
  const { session, service } = await requirePlatformOperator();
  if (!isActingTenantId(tenantId) || !isActingTenantId(profileId)) return { ok: false };
  const { data, error } = await service
    .from("profiles")
    .update({ is_active: active })
    .eq("id", profileId)
    .eq("tenant_id", tenantId)
    .eq("is_platform_operator", false)
    .select("display_name")
    .maybeSingle();
  if (error || !data) return { ok: false };
  await logPlatformEvent(service, {
    tenantId,
    actorId: session.userId,
    summary: `${active ? "Encendió" : "Apagó"} a ${data.display_name?.trim() || "un usuario"}`,
  });
  revalidatePath("/admin/cuentas", "layout");
  return { ok: true };
}

function field(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

export async function updateCustomerAccountInfo(
  _prev: { error: string | null },
  formData: FormData,
): Promise<{ error: string | null }> {
  const { service } = await requirePlatformOperator();
  const notSaved = { error: "No se pudo guardar. Inténtalo otra vez." };
  const tenantId = String(formData.get("tenant_id") ?? "").trim();
  if (!isActingTenantId(tenantId)) return notSaved;

  const holderName = field(formData, "holder_name");
  const holderEmail = field(formData, "holder_email").toLowerCase();
  const tradeName = field(formData, "trade_name");
  if (!holderName || !tradeName) return { error: "Faltan el titular o el nombre del negocio." };
  if (holderEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(holderEmail)) {
    return { error: "El correo no está bien escrito." };
  }

  const { data: tenant } = await service
    .from("tenants")
    .select("id, account_holder_email, brand")
    .eq("id", tenantId)
    .eq("kind", "customer")
    .maybeSingle();
  if (!tenant?.id) return notSaved;

  const previousEmail = String(tenant.account_holder_email ?? "")
    .trim()
    .toLowerCase();
  const rawBrand =
    tenant.brand && typeof tenant.brand === "object"
      ? (tenant.brand as Record<string, unknown>)
      : {};
  const brand = {
    ...rawBrand,
    trade_name: tradeName,
    legal_name: field(formData, "legal_name") || undefined,
    tax_nit: field(formData, "tax_nit") || undefined,
    tax_regime: field(formData, "tax_regime") || undefined,
    phone: field(formData, "phone") || undefined,
    whatsapp: field(formData, "whatsapp") || undefined,
    email: field(formData, "business_email") || undefined,
    address: field(formData, "address") || undefined,
    city: field(formData, "city") || undefined,
  };

  const { data: owner } = await service
    .from("profiles")
    .select("id, public_email")
    .eq("tenant_id", tenantId)
    .eq("is_platform_operator", false)
    .eq("job_role", "owner")
    .limit(1)
    .maybeSingle();

  if (owner?.id && holderEmail && holderEmail !== previousEmail) {
    const { error: authError } = await service.auth.admin.updateUserById(
      owner.id as string,
      { email: holderEmail, email_confirm: true },
    );
    if (authError) {
      console.error("[cuentas] email:", authError.message);
      return { error: "Ese correo ya lo usa otra persona. No se cambió nada." };
    }
  }

  const { error } = await service
    .from("tenants")
    .update({
      name: tradeName,
      account_holder_name: holderName,
      account_holder_email: holderEmail || null,
      brand,
    })
    .eq("id", tenant.id);

  if (error) {
    console.error("[cuentas] info:", error.message);
    return notSaved;
  }

  if (owner?.id) {
    await service
      .from("profiles")
      .update({
        display_name: holderName,
        public_email: holderEmail || null,
      })
      .eq("id", owner.id);
  }

  revalidatePath("/admin", "layout");
  redirect(`/admin/cuentas/${tenantId}`);
}
