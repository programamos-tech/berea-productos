/** Tipo de cliente: punto y palabra en morado (mayorista) o lavanda (minorista). */
export function CustomerKindLabel({
  wholesale,
  discountPercent,
}: {
  wholesale: boolean;
  discountPercent: number;
}) {
  return (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap ${
        wholesale
          ? "font-medium text-[#6a3fd1] dark:text-[#b79cf6]"
          : "text-[#4c4957] dark:text-zinc-300"
      }`}
    >
      <span
        className={`size-[7px] shrink-0 rounded-full ${
          wholesale
            ? "bg-[#7a4fe0] dark:bg-[#b79cf6]"
            : "bg-[#b79cf6] dark:bg-[#7a67a8]"
        }`}
        aria-hidden
      />
      {!wholesale
        ? "Minorista"
        : discountPercent > 0
          ? `Mayorista, ${discountPercent}%`
          : "Mayorista"}
    </span>
  );
}
