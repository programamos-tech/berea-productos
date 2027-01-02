import {
  ArrowLeftRight,
  Banknote,
  CreditCard,
  FileText,
  HandCoins,
  Landmark,
  LayoutList,
  Package,
  ReceiptText,
  ShoppingBag,
  User,
  Wallet,
  type LucideIcon,
} from "lucide-react";

/** `soft` es lo normal, `deep` lo que se distingue y `muted` lo anulado. */
export type IconTileTone = "soft" | "deep" | "muted";

const TONE_CLASS: Record<IconTileTone, string> = {
  soft: "bg-[var(--admin-coral-mist)] text-[var(--admin-coral-hover)] dark:bg-[#b79cf6]/10 dark:text-[#b79cf6]",
  deep: "bg-[#e5defc] text-[var(--admin-coral-deep)] dark:bg-[#b79cf6]/25 dark:text-[#ddd1fc]",
  muted: "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400",
};

/** Recuadro con ícono al inicio de cada renglón de un listado. */
export function IconTile({
  icon: Icon,
  tone = "soft",
}: {
  icon: LucideIcon;
  tone?: IconTileTone;
}) {
  return (
    <span
      className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${TONE_CLASS[tone]}`}
      aria-hidden
    >
      <Icon className="size-5" strokeWidth={1.75} />
    </span>
  );
}

/** Según la forma de pago que muestra Ventas. */
const PAYMENT_ICON: Record<string, LucideIcon> = {
  Efectivo: Banknote,
  Transferencia: Landmark,
  Datáfono: CreditCard,
  Mixto: Wallet,
  Crédito: HandCoins,
  "Sin pago": FileText,
  "Transferencia (web)": ShoppingBag,
  "En línea": ShoppingBag,
};

/** Efectivo en morado claro; lo que entra a cuentas o queda a crédito, más fuerte. */
export function PaymentTile({
  payment,
  cancelled,
}: {
  payment: string;
  cancelled: boolean;
}) {
  return (
    <IconTile
      icon={PAYMENT_ICON[payment] ?? ReceiptText}
      tone={
        cancelled
          ? "muted"
          : payment === "Efectivo" || payment === "Sin pago"
            ? "soft"
            : "deep"
      }
    />
  );
}

const ACTIVITY_ICON: [RegExp, LucideIcon][] = [
  [/^sale/, ReceiptText],
  [/^cash/, Wallet],
  [/^credit/, HandCoins],
  [/^customer/, User],
  [/^stock_transferred/, ArrowLeftRight],
  [/^(product|stock)/, Package],
];

/** Según el tipo de movimiento de Registros. */
export function ActivityTile({ action }: { action: string }) {
  return (
    <IconTile
      icon={
        ACTIVITY_ICON.find(([rule]) => rule.test(action))?.[1] ?? LayoutList
      }
      tone={
        action.endsWith("cancelled")
          ? "muted"
          : /^(sale|credit)/.test(action)
            ? "deep"
            : "soft"
      }
    />
  );
}
