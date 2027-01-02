"use client";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { useState } from "react";

const labelClass =
  "mb-2 block text-[15px] text-zinc-500 dark:text-zinc-400";

const platformEmail = process.env.NEXT_PUBLIC_PLATFORM_EMAIL ?? "";

function IconEye({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.65} className={className} aria-hidden>
      <path
        d="M2.25 12s3.75-7 9.75-7 9.75 7 9.75 7-3.75 7-9.75 7-9.75-7-9.75-7Z"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function IconEyeOff({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.65} className={className} aria-hidden>
      <path d="M3 3l18 18" strokeLinecap="round" />
      <path
        d="M10.7 10.7a3 3 0 104.6 4.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.88 5.24A10.4 10.4 0 0112 5c6 0 9.75 7 9.75 7a18.7 18.7 0 01-4.29 5.44M6.64 6.64A18.4 18.4 0 002.25 12s3.75 7 9.75 7c1.04 0 2-.15 2.9-.42"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const inputClass =
  "h-[52px] w-full rounded-lg border border-zinc-300 bg-white px-4 text-base text-zinc-900 outline-none transition-[border-color,box-shadow] focus:border-[var(--admin-coral)] focus:ring-2 focus:ring-[var(--admin-coral)]/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";

/** Supabase suele responder en inglés; lo pasamos a español y damos contexto útil. */
function friendlyAuthError(raw: string): string {
  const m = raw.trim().toLowerCase();
  if (
    m.includes("invalid login") ||
    m.includes("invalid credentials") ||
    m.includes("invalid_grant") ||
    m.includes("wrong password")
  ) {
    return "Correo o contraseña incorrectos. Si eliminaste el usuario en Supabase o cambió la clave, crea de nuevo la cuenta o pide acceso al administrador.";
  }
  if (m.includes("email not confirmed")) {
    return "Tienes que confirmar el correo antes de entrar. Revisa tu bandeja o habilita “Confirm email” en Auth.";
  }
  if (m.includes("too many requests") || m.includes("rate limit")) {
    return "Demasiados intentos. Espera un momento y vuelve a probar.";
  }
  if (m.includes("network") || m.includes("fetch")) {
    return "No hay conexión o el servidor no respondió. Revisa tu internet e intenta de nuevo.";
  }
  return raw;
}

export function AdminLoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const form = e.currentTarget;
    const email = (form.elements.namedItem("email") as HTMLInputElement).value;
    const password = (form.elements.namedItem("password") as HTMLInputElement)
      .value;

    const supabase = createSupabaseBrowserClient();
    const { error: signErr } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (signErr) {
      setLoading(false);
      setError(friendlyAuthError(signErr.message));
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    let dest = "/admin";
    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("is_platform_operator")
        .eq("id", user.id)
        .maybeSingle();
      if (profile?.is_platform_operator) dest = "/admin/cuentas";
    }
    setLoading(false);
    router.replace(dest);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error ? (
        <p className="rounded-lg bg-red-50 px-3.5 py-3 text-sm leading-relaxed text-red-800 dark:bg-red-950/40 dark:text-red-200">
          {error}
        </p>
      ) : null}
      <label className="block">
        <span className={labelClass}>Correo electrónico</span>
        <input
          name="email"
          type="email"
          required
          autoComplete="username"
          defaultValue={platformEmail}
          className={inputClass}
        />
      </label>
      <label className="block">
        <span className={labelClass}>Contraseña</span>
        <div className="relative">
          <input
            name="password"
            type={showPassword ? "text" : "password"}
            required
            autoComplete="current-password"
            className={`${inputClass} pr-14`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-1 top-1 flex size-11 items-center justify-center rounded-md text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
            aria-pressed={showPassword}
          >
            {showPassword ? (
              <IconEyeOff className="size-[18px]" />
            ) : (
              <IconEye className="size-[18px]" />
            )}
          </button>
        </div>
      </label>
      <button
        type="submit"
        disabled={loading}
        className="mt-2 min-h-[52px] w-full rounded-lg bg-[var(--admin-coral)] text-base font-medium text-white outline-none transition-[background-color,opacity] hover:bg-[var(--admin-coral-hover)] focus-visible:ring-2 focus-visible:ring-[var(--admin-coral)]/50 focus-visible:ring-offset-2 disabled:opacity-50 dark:focus-visible:ring-offset-zinc-950"
      >
        {loading ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
