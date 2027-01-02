/** Comprobantes de pago: qué archivos se aceptan. Sirve en cliente y servidor. */

export const RECEIPT_MAX_BYTES = 15 * 1024 * 1024;

const EXTENSION: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heic",
  "application/pdf": "pdf",
};

export const RECEIPT_ACCEPT = Object.keys(EXTENSION).join(",");

export function receiptExtension(type: string): string | null {
  return EXTENSION[type] ?? null;
}

/** Revisa los primeros bytes: el archivo es de verdad una foto o un PDF. */
export function looksLikeReceipt(bytes: Uint8Array): boolean {
  const text = (from: number, to: number) =>
    String.fromCharCode(...bytes.subarray(from, to));
  return (
    (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) ||
    text(1, 4) === "PNG" ||
    (text(0, 4) === "RIFF" && text(8, 12) === "WEBP") ||
    (text(4, 8) === "ftyp" && /^(hei|hev|mif|msf)/.test(text(8, 12))) ||
    text(0, 5) === "%PDF-"
  );
}
