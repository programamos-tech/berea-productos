import { AdminAuthShell } from "@/components/admin/AdminAuthShell";
import { AdminLoginForm } from "@/components/admin/LoginForm";
import { adminSupportWhatsAppUrl } from "@/lib/brand";

export default function AdminLoginPage() {
  return (
    <AdminAuthShell>
      <div>
        <h1 className="mb-6 text-center text-2xl font-medium">Entra a tu negocio</h1>
        <AdminLoginForm />
      </div>
      <p className="text-center text-[15px] text-zinc-500 dark:text-zinc-400">
        ¿No puedes entrar?{" "}
        <a
          href={adminSupportWhatsAppUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[var(--admin-coral-hover)] hover:underline dark:text-[var(--admin-coral-soft)]"
        >
          Escríbenos
        </a>
      </p>
    </AdminAuthShell>
  );
}
