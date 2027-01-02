import { redirect } from "next/navigation";
import { signOutAdmin } from "@/app/actions/admin/auth";
import { AdminAuthShell } from "@/components/admin/AdminAuthShell";
import { adminSupportWhatsAppUrl } from "@/lib/brand";
import { panelPrimaryBtnClass, panelSecondaryBtnClass } from "@/lib/panel-styles";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Usuario apagado o cuenta suspendida. No usa `loadAdminPermissions`, que redirige aquí. */
export default async function AdminSinAccesoPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");
  const { data: profile } = await supabase
    .from("profiles")
    .select("is_active, is_platform_operator, tenants(status)")
    .eq("id", user.id)
    .maybeSingle();
  const tenant = profile?.tenants as unknown as { status?: string } | null;
  const suspended = !profile?.is_platform_operator && tenant?.status === "suspended";
  if (profile?.is_active && !suspended) redirect("/admin");

  return (
    <AdminAuthShell>
      <div className="text-center">
        <h1 className="text-2xl font-medium">
          {suspended ? "La cuenta está suspendida" : "Tu usuario está apagado"}
        </h1>
        <p className="mt-3 text-body text-zinc-500 dark:text-zinc-400">
          {suspended
            ? "Tu información está guardada. Escríbenos para activarla otra vez."
            : "Pídele a quien administra tu negocio que lo encienda en Equipo."}
        </p>
        {suspended ? (
          <a
            href={adminSupportWhatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`${panelPrimaryBtnClass} mt-6 h-12 w-full`}
          >
            Escribir a Berea
          </a>
        ) : null}
        <form action={signOutAdmin} className="mt-3">
          <button type="submit" className={`${panelSecondaryBtnClass} w-full`}>
            Cerrar sesión
          </button>
        </form>
      </div>
    </AdminAuthShell>
  );
}
