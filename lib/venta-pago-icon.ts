import {
  ArrowLeftRight,
  Banknote,
  ClipboardList,
  CreditCard,
  FileText,
  Globe,
  HandCoins,
  Layers,
  type LucideIcon,
} from "lucide-react";
import { isPosCardPayment } from "@/lib/pos-card-payment";

export function ventaPagoIcon(
  wompiReference: string | null | undefined,
  opts?: { checkoutPaymentMethod?: string | null },
): { Icon: LucideIcon; label: string } {
  const r = wompiReference?.trim() ?? "";
  if (r === "POS:cash") {
    return { Icon: Banknote, label: "Efectivo" };
  }
  if (r === "POS:transfer") {
    if (isPosCardPayment(r, opts?.checkoutPaymentMethod)) {
      return { Icon: CreditCard, label: "Datáfono" };
    }
    return { Icon: ArrowLeftRight, label: "Transferencia" };
  }
  if (r === "POS:mixed") {
    return { Icon: Layers, label: "Mixto" };
  }
  if (r === "POS:credit") {
    return { Icon: HandCoins, label: "Crédito" };
  }
  if (r === "POS:quotation") {
    return { Icon: FileText, label: "Cotización" };
  }
  if (r.startsWith("POS:")) {
    return { Icon: ClipboardList, label: "Mostrador" };
  }
  if (opts?.checkoutPaymentMethod === "transfer") {
    return { Icon: ArrowLeftRight, label: "Transferencia" };
  }
  return { Icon: Globe, label: "En línea" };
}
