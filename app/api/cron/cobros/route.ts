import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { runDailyBilling } from "@/lib/platform-reminders";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

export const dynamic = "force-dynamic";

/** Vercel llama esta ruta cada día con `CRON_SECRET` en la cabecera. */
function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const got = Buffer.from(request.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  return got.length === want.length && timingSafeEqual(got, want);
}

export async function GET(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  try {
    const result = await runDailyBilling(createSupabaseServiceClient());
    return NextResponse.json(result, { status: result.failed > 0 ? 500 : 200 });
  } catch (e) {
    console.error("[cobros]", e);
    return NextResponse.json({ error: "Falló la tarea" }, { status: 500 });
  }
}
