"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export function ExpenseConceptsFlash({
  message,
  variant,
  clearParam,
}: {
  message: string;
  variant: "ok" | "error";
  clearParam: "ok" | "error";
}) {
  const [visible, setVisible] = useState(true);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    setVisible(true);
    const hide = window.setTimeout(() => setVisible(false), 2800);
    const clear = window.setTimeout(() => {
      const p = new URLSearchParams(searchParams.toString());
      p.delete(clearParam);
      const qs = p.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }, 3200);
    return () => {
      window.clearTimeout(hide);
      window.clearTimeout(clear);
    };
  }, [message, clearParam, pathname, router, searchParams]);

  if (!visible) return null;

  const className =
    variant === "ok"
      ? "transition-opacity text-[15px] text-[var(--admin-profit)] dark:text-[var(--admin-profit-dark)]"
      : "transition-opacity text-[15px] text-[#8a5a00] dark:text-amber-300";

  return (
    <p className={className} role="status">
      {message}
    </p>
  );
}
