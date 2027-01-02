"use server";

import { revalidatePath } from "next/cache";
import type { PlatformFormState } from "@/app/actions/admin/platform-billing";
import { isActingTenantId as isUuid } from "@/lib/platform-operator";
import { requirePlatformOperator } from "@/lib/platform-operator-actions";

const RETRY = "No se pudo guardar. Inténtalo otra vez.";

export async function createSupportTicketAction(
  prev: PlatformFormState,
  formData: FormData,
): Promise<PlatformFormState> {
  const { session, service } = await requirePlatformOperator();
  const fail = (error: string) => ({ error, saved: prev.saved });
  const text = (key: string) => String(formData.get(key) ?? "").trim();
  const tenantId = text("tenant_id");
  if (!isUuid(tenantId)) return fail("Elige la cuenta.");
  if (!text("title")) return fail("Escribe qué necesitan.");

  const { error } = await service.from("support_tickets").insert({
    tenant_id: tenantId,
    title: text("title"),
    detail: text("detail") || null,
    contact_name: text("contact_name") || null,
    priority: text("priority") === "high" ? "high" : "normal",
    created_by: session.userId,
  });
  if (error) {
    console.error("[plataforma] soporte:", error.message);
    return fail(RETRY);
  }
  revalidatePath("/admin/cuentas", "layout");
  return { error: null, saved: prev.saved + 1 };
}

/** Guarda una nota, un cambio de estado o las dos cosas. */
export async function updateSupportTicketAction(
  prev: PlatformFormState,
  formData: FormData,
): Promise<PlatformFormState> {
  const { session, service } = await requirePlatformOperator();
  const fail = (error: string) => ({ error, saved: prev.saved });
  const id = String(formData.get("ticket_id") ?? "");
  const status = String(formData.get("status") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  if (!isUuid(id) || !["open", "waiting", "done"].includes(status)) return fail(RETRY);

  if (note) {
    const { error } = await service
      .from("support_notes")
      .insert({ ticket_id: id, body: note, created_by: session.userId });
    if (error) {
      console.error("[plataforma] nota:", error.message);
      return fail(RETRY);
    }
  }
  const now = new Date().toISOString();
  const { data, error } = await service
    .from("support_tickets")
    .update({ status, updated_at: now, closed_at: status === "done" ? now : null })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error || !data) return fail(note ? "La nota se guardó, pero el estado no cambió." : RETRY);
  revalidatePath("/admin/cuentas", "layout");
  return { error: null, saved: prev.saved + 1 };
}
