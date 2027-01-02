"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function AdminDashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[admin dashboard]", error);
  }, [error]);

  const isNetworkError = /failed to fetch|networkerror|load failed/i.test(
    error.message,
  );

  function handleRetry() {
    if (isNetworkError) {
      window.location.reload();
      return;
    }
    reset();
  }

  return (
    <div className="text-[15px] text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)]">
      <p className="font-medium">No se pudo cargar esta sección del panel</p>
      <p className="mt-2 text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)]">
        {isNetworkError
          ? "No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo."
          : error.message || "Ocurrió un error al consultar los datos."}
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleRetry}
          className="inline-flex border border-zinc-300 bg-white text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)] hover:bg-zinc-50 dark:border-zinc-700 dark:bg-transparent dark:hover:bg-zinc-800 h-11 items-center justify-center rounded-lg px-4 text-[15px] transition-colors"
        >
          Reintentar
        </button>
        <Link
          href="/admin/ventas"
          className="inline-flex border border-zinc-300 text-[var(--admin-loss)] dark:text-[var(--admin-loss-dark)] hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800 h-11 items-center justify-center rounded-lg px-4 text-[15px] transition-colors"
        >
          Ir a ventas
        </Link>
      </div>
    </div>
  );
}
