import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ExpenseConceptsFlash } from "@/components/admin/ExpenseConceptsFlash";
import { ExpenseConceptsManager } from "@/components/admin/ExpenseConceptsManager";
import { loadAdminPermissions } from "@/lib/load-admin-permissions";
import { fetchStoreExpenseConcepts } from "@/lib/store-expense-concepts";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function flashMessage(code: string | undefined): string | null {
  switch (code) {
    case "created":
      return "Concepto creado.";
    case "updated":
      return "Concepto actualizado.";
    case "deleted":
      return "Concepto eliminado.";
    case "deactivated":
      return "Concepto desactivado (ya tenía gastos asociados).";
    default:
      return null;
  }
}

function errorMessage(code: string | undefined): string | null {
  switch (code) {
    case "name":
      return "El nombre debe tener al menos 2 caracteres.";
    case "kinds":
      return "Elige si es gasto o egreso.";
    case "duplicate":
      return "Ya existe un concepto con ese nombre.";
    case "system":
      return "Ese concepto del sistema no se puede eliminar.";
    case "missing":
    case "invalid":
      return "Concepto no encontrado.";
    case "db":
      return "No se pudo guardar. Prueba de nuevo.";
    default:
      return null;
  }
}

export default async function AdminExpenseConceptsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const perm = await loadAdminPermissions();
  if (!perm?.permissions.egresos_ver) redirect("/admin");
  if (!perm.permissions.egresos_crear) redirect("/admin/egresos");

  const sp = await searchParams;
  const ok = typeof sp.ok === "string" ? sp.ok : undefined;
  const error = typeof sp.error === "string" ? sp.error : undefined;
  const okText = flashMessage(ok);
  const errText = errorMessage(error);

  const supabase = await createSupabaseServerClient();
  const rows = await fetchStoreExpenseConcepts(supabase);

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <ExpenseConceptsManager
        rows={rows}
        branchName={perm.branchContext?.active.name}
      >
        <Suspense fallback={null}>
          {okText ? (
            <ExpenseConceptsFlash
              message={okText}
              variant="ok"
              clearParam="ok"
            />
          ) : null}
          {errText ? (
            <ExpenseConceptsFlash
              message={errText}
              variant="error"
              clearParam="error"
            />
          ) : null}
        </Suspense>
      </ExpenseConceptsManager>
    </div>
  );
}
