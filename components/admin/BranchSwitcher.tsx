"use client";

import { useAdminTheme } from "@/components/admin/AdminThemeProvider";
import {
  branchSafeAdminPath,
  writeActiveBranchCookie,
  type BranchRef,
} from "@/lib/branch-context";
import { BereaLogo } from "@/components/brand/BereaLogo";
import {
  shouldUnoptimizeStorageImageUrl,
  storagePublicObjectUrl,
} from "@/lib/storage-public-url";
import { Check, ChevronDown } from "lucide-react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";

function BranchSwitchLoading({ branchName }: { branchName: string }) {
  const theme = useAdminTheme()?.resolved ?? "light";
  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      data-admin-theme={theme}
      className="account-switch-overlay fixed inset-0 z-[300] flex items-center justify-center bg-white dark:bg-zinc-950"
      role="status"
      aria-live="assertive"
      aria-busy="true"
      aria-label={`Cargando ${branchName}`}
    >
      <div className="flex flex-col items-center">
        <BereaLogo accent className="h-7 text-zinc-900 dark:text-white" />
        <p className="mt-4 text-[13px] font-medium tracking-tight text-zinc-400 dark:text-zinc-500">
          Cargando {branchName}…
        </p>
      </div>
    </div>,
    document.body,
  );
}

function BranchOptionMark({ branch }: { branch: BranchRef }) {
  const logoUrl = storagePublicObjectUrl(branch.logoPath);
  if (logoUrl) {
    return (
      <Image
        src={logoUrl}
        alt=""
        width={28}
        height={28}
        unoptimized={shouldUnoptimizeStorageImageUrl(logoUrl)}
        className="size-7 shrink-0 rounded-md border border-zinc-200 bg-white object-cover dark:border-zinc-700"
      />
    );
  }
  return (
    <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-zinc-100 text-[10px] font-bold text-zinc-500 dark:bg-zinc-800 dark:text-zinc-300">
      {branch.name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

export function BranchSwitcher({
  active,
  branches,
  className = "",
  align = "left",
}: {
  active: BranchRef;
  branches: BranchRef[];
  className?: string;
  /** Lado del botón al que se pega la lista. */
  align?: "left" | "right";
}) {
  const pathname = usePathname();
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const [open, setOpen] = useState(false);
  const [switchingBranch, setSwitchingBranch] = useState<BranchRef | null>(null);
  const [switching, startSwitch] = useTransition();

  const selectBranch = (branchId: string) => {
    setOpen(false);
    const selected = branches.find((branch) => branch.id === branchId);
    if (!selected || branchId === active.id) return;
    setSwitchingBranch(selected);
    writeActiveBranchCookie(branchId);
    const target = branchSafeAdminPath(pathname);
    startSwitch(() => {
      if (target !== pathname) router.replace(target);
      router.refresh();
    });
  };

  useEffect(() => {
    if (!open) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  if (branches.length <= 1) {
    return (
      <p className={`min-w-0 truncate text-sm ${className}`}>{active.name}</p>
    );
  }

  return (
    <div ref={containerRef} className={`relative min-w-0 ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        title="Cambiar sucursal"
        className="inline-flex min-h-11 max-w-full items-center gap-1.5 rounded text-left text-sm outline-none transition-colors hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-[var(--admin-coral)]/50 lg:min-h-8 dark:hover:text-zinc-100"
      >
        <span className="min-w-0 truncate">{active.name}</span>
        <ChevronDown
          className={`size-3.5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>

      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-label="Cambiar sucursal"
          className={`absolute top-full z-[80] mt-1 w-52 overflow-hidden rounded-lg border border-zinc-200 bg-white p-1 shadow-lg shadow-zinc-950/10 dark:border-zinc-700 dark:bg-zinc-900 dark:shadow-black/30 ${align === "right" ? "right-0" : "left-0"}`}
        >
          {branches.map((branch) => {
            const selected = branch.id === active.id;
            return (
              <button
                key={branch.id}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                disabled={switching}
                onClick={() => selectBranch(branch.id)}
                className={`flex min-h-11 w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-[var(--admin-coral)]/50 ${
                  selected
                    ? "bg-[var(--admin-coral-mist)] font-medium text-zinc-900 dark:bg-white/[0.08] dark:text-white"
                    : "text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800/70 dark:hover:text-white"
                }`}
              >
                <BranchOptionMark branch={branch} />
                <span className="min-w-0 flex-1 truncate">{branch.name}</span>
                {selected ? (
                  <Check className="size-3.5 shrink-0 text-[var(--admin-coral)] dark:text-[var(--admin-coral-soft)]" aria-hidden />
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
      {switching && switchingBranch ? (
        <BranchSwitchLoading branchName={switchingBranch.name} />
      ) : null}
    </div>
  );
}
