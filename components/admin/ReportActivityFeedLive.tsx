"use client";

import Link from "next/link";
import { STATUS_DOT_CLASS, type StatusDotTone } from "@/components/admin/StatusDot";
import { useEffect, useRef, useState } from "react";
import { actionTypeLabel, type AdminActivityAction } from "@/lib/admin-activity-log";
import type { ActivityFeedItem } from "@/lib/admin-activity-feed";
import { REPORT_STORE_TIME_ZONE } from "@/lib/admin-report-range";
import {
  panelLinkClass,
  panelMutedClass,
  panelRowClass,
  panelSectionTitleClass,
  panelStrongClass,
} from "@/lib/panel-styles";
import { isDocumentVisible, trimSet } from "@/lib/document-visibility";

const POLL_MS = 15_000;
const MAX_ITEMS = 18;
/** En Reportes se ven las más nuevas; el resto está en Registros. */
const VISIBLE_ITEMS = 5;
const KNOWN_IDS_CAP = 200;

function formatRelativeWhen(iso: string, nowMs: number): string {
  try {
    const then = new Date(iso).getTime();
    const sec = Math.max(0, Math.floor((nowMs - then) / 1000));
    if (sec < 60) return "hace un momento";
    const min = Math.floor(sec / 60);
    if (min < 60) return `hace ${min} min`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `hace ${hr} h`;
    return new Intl.DateTimeFormat("es-CO", {
      timeZone: REPORT_STORE_TIME_ZONE,
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function activityTone(action: AdminActivityAction): StatusDotTone {
  switch (action) {
    case "sale_created":
    case "credit_payment":
      return "green";
    case "sale_cancelled":
    case "credit_payment_cancelled":
      return "red";
    case "stock_adjusted":
    case "stock_transferred":
      return "amber";
    default:
      return "gray";
  }
}

export function ReportActivityFeedLive({
  initialItems,
}: {
  initialItems: ActivityFeedItem[];
}) {
  const [items, setItems] = useState(initialItems);
  const [freshIds, setFreshIds] = useState<Set<string>>(() => new Set());
  const [nowMs, setNowMs] = useState(() => Date.now());
  const knownIdsRef = useRef(new Set(initialItems.map((i) => i.id)));

  useEffect(() => {
    const tick = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(tick);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    let abort: AbortController | undefined;

    const clearTimer = () => {
      if (timer != null) {
        window.clearTimeout(timer);
        timer = undefined;
      }
    };

    const schedule = (ms: number) => {
      clearTimer();
      if (cancelled) return;
      timer = window.setTimeout(() => {
        void runPoll();
      }, ms);
    };

    async function runPoll() {
      if (cancelled || !isDocumentVisible()) return;

      abort?.abort();
      abort = new AbortController();

      try {
        const res = await fetch("/api/admin/activity-feed", {
          cache: "no-store",
          signal: abort.signal,
        });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { items?: ActivityFeedItem[] };
        const next = (data.items ?? []).slice(0, MAX_ITEMS);
        if (cancelled) return;

        const incoming = next.filter((row) => !knownIdsRef.current.has(row.id));
        if (incoming.length > 0) {
          for (const row of incoming) knownIdsRef.current.add(row.id);
          trimSet(knownIdsRef.current, KNOWN_IDS_CAP);
          setFreshIds((prev) => {
            const s = new Set(prev);
            for (const row of incoming) s.add(row.id);
            return s;
          });
          window.setTimeout(() => {
            if (cancelled) return;
            setFreshIds((prev) => {
              const s = new Set(prev);
              for (const row of incoming) s.delete(row.id);
              return s;
            });
          }, 1400);
        } else {
          for (const row of next) knownIdsRef.current.add(row.id);
          trimSet(knownIdsRef.current, KNOWN_IDS_CAP);
        }
        setItems(next);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        /* silencioso: reintenta en el siguiente ciclo */
      } finally {
        if (!cancelled && isDocumentVisible()) {
          schedule(POLL_MS);
        }
      }
    }

    const onVisibility = () => {
      if (cancelled) return;
      if (isDocumentVisible()) {
        void runPoll();
      } else {
        clearTimer();
        abort?.abort();
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    if (isDocumentVisible()) {
      schedule(POLL_MS);
    }

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
      clearTimer();
      abort?.abort();
    };
  }, []);

  return (
    <section>
      <div className="flex items-center justify-between gap-3">
        <h2 className={panelSectionTitleClass}>Actividad reciente</h2>
        <Link href="/admin/actividades" className={`text-[15px] ${panelLinkClass}`}>
          Ver todo
        </Link>
      </div>

      {items.length === 0 ? (
        <p className={`mt-4 text-[15px] ${panelMutedClass}`}>
          Todavía no hay actividades.
        </p>
      ) : (
        <ul role="list" className="mt-3">
          {items.slice(0, VISIBLE_ITEMS).map((row) => {
            const body = (
              <>
                <span
                  className={`size-[7px] shrink-0 rounded-full max-sm:mt-2 ${STATUS_DOT_CLASS[activityTone(row.action_type)]}`}
                  aria-hidden
                />
                <span className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                  <span className={`truncate text-body ${panelStrongClass}`}>
                    <span className="sr-only">{actionTypeLabel(row.action_type)}: </span>
                    {row.summary}
                  </span>
                  <span className={`truncate text-caption sm:shrink-0 ${panelMutedClass}`}>
                    {row.actor ? `${row.actor} · ` : ""}
                    <time dateTime={row.created_at}>
                      {formatRelativeWhen(row.created_at, nowMs)}
                    </time>
                  </span>
                </span>
              </>
            );
            return (
              <li
                key={row.id}
                className={`${panelRowClass} first:border-t-0 ${freshIds.has(row.id) ? "reports-activity-fresh" : ""}`}
              >
                {row.href ? (
                  <Link
                    href={row.href}
                    className="flex gap-3 py-2.5 sm:items-center transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-900/60"
                  >
                    {body}
                  </Link>
                ) : (
                  <div className="flex gap-3 py-2.5 sm:items-center">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
