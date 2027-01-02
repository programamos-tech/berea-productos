"use client";

import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { BereaLoading } from "@/components/brand/BereaLoading";

export type AccountSwitchPayload =
  | {
      mode: "enter";
      name: string;
      logoSrc: string;
      holderName: string;
    }
  | {
      mode: "leave";
    };

const MIN_VISIBLE_MS = 700;
const SAFETY_MS = 15000;

const AccountSwitchContext = createContext<
  ((payload: AccountSwitchPayload) => void) | null
>(null);

export function useAccountSwitchLoading() {
  return useContext(AccountSwitchContext) ?? (() => {});
}

function destinationReached(pathname: string, mode: AccountSwitchPayload["mode"]) {
  if (mode === "leave") return pathname === "/admin/cuentas";
  return (
    pathname.startsWith("/admin") &&
    pathname !== "/admin/cuentas" &&
    pathname !== "/admin/login"
  );
}

export function AccountSwitchLoadingProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [payload, setPayload] = useState<AccountSwitchPayload | null>(null);
  const startedAtRef = useRef(0);

  const begin = useCallback((next: AccountSwitchPayload) => {
    startedAtRef.current = Date.now();
    setPayload(next);
  }, []);

  useEffect(() => {
    if (!payload) return;
    if (!destinationReached(pathname, payload.mode)) return;
    const wait = Math.max(
      0,
      MIN_VISIBLE_MS - (Date.now() - startedAtRef.current),
    );
    const t = window.setTimeout(() => setPayload(null), wait);
    return () => window.clearTimeout(t);
  }, [pathname, payload]);

  useEffect(() => {
    if (!payload) return;
    const t = window.setTimeout(() => setPayload(null), SAFETY_MS);
    return () => window.clearTimeout(t);
  }, [payload]);

  const value = useMemo(() => begin, [begin]);

  return (
    <AccountSwitchContext.Provider value={value}>
      {children}
      {payload ? (
        <BereaLoading label={payload.mode === "enter" ? payload.name : "Cuentas"} />
      ) : null}
    </AccountSwitchContext.Provider>
  );
}
