import { StatusDot } from "@/components/admin/StatusDot";
import Link from "next/link";
import { fetchCashSessionForBusinessDay } from "@/lib/cash-register";
import { formatCop } from "@/lib/money";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const chipClass =
  "text-[15px] text-zinc-900 underline-offset-4 hover:underline dark:text-zinc-100";

/**
 * Señal de cierre del día (Por periodo, un solo día).
 * No duplica el historial de Caja: solo OK / faltante / sobrante + link.
 */
export async function ReportDayCashCloseChip({ dayYmd }: { dayYmd: string }) {
  const supabase = await createSupabaseServerClient();
  const session = await fetchCashSessionForBusinessDay(supabase, dayYmd);

  if (!session) {
    return (
      <Link
        href="/admin/caja"
        className={chipClass}
      >
        <StatusDot tone="gray">Sin cierre ese día</StatusDot>
      </Link>
    );
  }

  if (session.status === "open") {
    return (
      <Link
        href="/admin/caja"
        className={chipClass}
      >
        <StatusDot tone="amber">Caja abierta</StatusDot>
      </Link>
    );
  }

  const diff = session.cash_difference_cents;
  const href = `/admin/caja/${session.id}`;

  if (diff == null || diff === 0) {
    return (
      <Link
        href={href}
        className={chipClass}
      >
        <StatusDot tone="green">Cuadró</StatusDot>
      </Link>
    );
  }

  if (diff < 0) {
    return (
      <Link
        href={href}
        className={chipClass}
      >
        <StatusDot tone="red">Faltante {formatCop(Math.abs(diff))}</StatusDot>
      </Link>
    );
  }

  return (
    <Link
      href={href}
      className={chipClass}
      >
        <StatusDot tone="amber">Sobrante {formatCop(diff)}</StatusDot>
    </Link>
  );
}

export function ReportDayCashCloseChipSkeleton() {
  return (
    <span
      className="inline-block h-6 w-24 animate-pulse rounded-full bg-zinc-100/80 dark:bg-zinc-800/80"
      aria-hidden
    />
  );
}
