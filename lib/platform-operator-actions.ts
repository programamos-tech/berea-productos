import { redirect } from "next/navigation";
import { loadAdminPermissions, type AdminSession } from "@/lib/load-admin-permissions";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

export type PlatformService = ReturnType<typeof createSupabaseServiceClient>;

/**
 * Puerta de toda la administración de Berea. El cliente de servicio se salta las
 * políticas de la base, así que nunca se entrega sin comprobar antes al operador.
 */
export async function requirePlatformOperator(): Promise<{
  session: AdminSession;
  service: PlatformService;
}> {
  const session = await loadAdminPermissions();
  if (!session) redirect("/admin/login");
  if (!session.isPlatformOperator) redirect("/admin");
  return { session, service: createSupabaseServiceClient() };
}

/** Deja en el historial de la cuenta quién hizo qué. No frena la acción si falla. */
export async function logPlatformEvent(
  service: PlatformService,
  input: { tenantId: string; actorId: string; summary: string },
): Promise<void> {
  const { error } = await service.from("platform_events").insert({
    tenant_id: input.tenantId,
    actor_id: input.actorId,
    summary: input.summary,
  });
  if (error) console.error("[plataforma] historial:", error.message);
}
