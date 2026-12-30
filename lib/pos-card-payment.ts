/**
 * Datáfono en ventas de mostrador.
 *
 * La venta conserva `wompi_reference = POS:transfer` (o `POS:mixed`) para que los
 * reportes la sigan sumando como dinero que no es efectivo; el datáfono se distingue
 * con `checkout_payment_method = 'card'`. El cierre de caja lo muestra aparte.
 */
export const POS_CARD_CHECKOUT_METHOD = "card" as const;

/** Medio por el que entró la parte que no es efectivo. */
export type PosElectronicMethod = "transfer" | "card";

export function isPosCardPayment(
  wompiReference: string | null | undefined,
  checkoutPaymentMethod: string | null | undefined,
): boolean {
  const r = wompiReference?.trim() ?? "";
  return (
    checkoutPaymentMethod === POS_CARD_CHECKOUT_METHOD &&
    (r === "POS:transfer" || r === "POS:mixed")
  );
}
