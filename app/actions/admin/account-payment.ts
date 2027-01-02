"use server";

import { createHash, randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import {
  ACCOUNT_RECEIPTS_BUCKET,
  loadAccountDebts,
  loadBillingViewer,
} from "@/lib/account-billing";
import { formatCop } from "@/lib/money";
import { logPlatformEvent } from "@/lib/platform-operator-actions";
import { looksLikeReceipt, RECEIPT_MAX_BYTES, receiptExtension } from "@/lib/receipt-file";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

const RETRY = "No se pudo subir. Revisa tu conexión e inténtalo otra vez.";

/** Da un permiso de un solo uso para subir el archivo directo al almacenamiento. */
export async function startReceiptUploadAction(
  type: string,
  size: number,
): Promise<{ error: string } | { path: string; token: string }> {
  const viewer = await loadBillingViewer();
  if (!viewer?.canPay) return { error: "Solo quien administra la cuenta puede subirlo." };
  const extension = receiptExtension(type);
  if (!extension) return { error: "Sube una foto o un PDF." };
  if (!(size > 0 && size <= RECEIPT_MAX_BYTES)) return { error: "El archivo pesa más de 15 MB." };
  if (!(await loadAccountDebts()).some((debt) => !debt.inReview)) {
    return { error: "No tienes pagos pendientes." };
  }
  const path = `${viewer.tenantId}/${randomUUID()}.${extension}`;
  const { data, error } = await createSupabaseServiceClient()
    .storage.from(ACCOUNT_RECEIPTS_BUCKET)
    .createSignedUploadUrl(path);
  if (error) {
    console.error("[pagar] permiso:", error.message);
    return { error: RETRY };
  }
  return { path, token: data.token };
}

/**
 * Comprueba que el archivo llegó y lo deja por confirmar. Con eso la cuenta deja de estar
 * bloqueada, sin esperar a que Berea lo revise.
 */
export async function confirmReceiptAction(path: string): Promise<{ error: string | null }> {
  const viewer = await loadBillingViewer();
  if (!viewer?.canPay) return { error: "Solo quien administra la cuenta puede subirlo." };
  const [folder, file, ...rest] = path.split("/");
  if (folder !== viewer.tenantId || !/^[0-9a-f-]{36}\.[a-z]{3,4}$/.test(file ?? "") || rest.length) {
    return { error: RETRY };
  }
  const debts = (await loadAccountDebts()).filter((debt) => !debt.inReview);
  if (debts.length === 0) return { error: null };

  const service = createSupabaseServiceClient();
  const bucket = service.storage.from(ACCOUNT_RECEIPTS_BUCKET);
  const { data: blob, error: downloadError } = await bucket.download(path);
  if (downloadError || !blob) {
    console.error("[pagar] el archivo no llegó:", downloadError?.message);
    return { error: RETRY };
  }
  const bytes = new Uint8Array(await blob.arrayBuffer());
  if (!looksLikeReceipt(bytes)) {
    await bucket.remove([path]);
    return { error: "Ese archivo no es una foto ni un PDF. Sube otro." };
  }

  const total = debts.reduce((sum, debt) => sum + (debt.amountCents ?? 0), 0);
  const { data: receipt, error } = await service
    .from("platform_receipts")
    .insert({
      tenant_id: viewer.tenantId,
      storage_path: path,
      file_hash: createHash("sha256").update(bytes).digest("hex"),
      amount_cents: total,
      uploaded_by: viewer.userId,
    })
    .select("id")
    .single();
  if (error || !receipt) {
    if (error?.code === "23505") {
      await bucket.remove([path]);
      return { error: "Ese comprobante ya lo habías enviado. Sube el de este pago." };
    }
    console.error("[pagar] comprobante:", error?.message);
    return { error: RETRY };
  }
  const { data: covered, error: chargeError } = await service
    .from("platform_charges")
    .update({ receipt_id: receipt.id })
    .eq("tenant_id", viewer.tenantId)
    .in("period", debts.map((debt) => `${debt.month}-01`))
    .is("paid_on", null)
    .is("voided_at", null)
    .select("id");
  if (chargeError || !covered?.length) {
    console.error("[pagar] cobros:", chargeError?.message ?? "ninguno");
    await service.from("platform_receipts").delete().eq("id", receipt.id);
    return { error: RETRY };
  }
  await logPlatformEvent(service, {
    tenantId: viewer.tenantId,
    actorId: viewer.userId,
    summary: `Subió un comprobante por ${formatCop(total)}`,
  });
  revalidatePath("/admin", "layout");
  return { error: null };
}
