"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PLAN_LIMITS, formatResetIn } from "@/config/plans";
import { ClientApiError } from "@/lib/api-client";
import type { UsageStatus } from "@/lib/types";

/** Current time, refreshed every 30 s (kept out of render for the React compiler). */
export function useNow(intervalMs = 30_000): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const t = setInterval(tick, intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

/** Calls the user can start right now (window and week permitting), plus bonus calls. */
export function callsLeft(u: UsageStatus): number {
  const windowLeft = Math.max(0, u.window.limits.sessions - u.window.used.sessions);
  const weekLeft = Math.max(0, u.weekly.limit - u.weekly.used);
  return Math.min(windowLeft, weekLeft) + u.bonusSessions;
}

/** "Resets in 3 h 12 m", or a hint that the window starts on first use. */
export function resetLabel(resetsAt: string | null, now: number | null, idle = "Starts when you practise"): string {
  if (!resetsAt) return idle;
  if (now === null) return "";
  const ms = new Date(resetsAt).getTime() - now;
  return ms <= 0 ? "Resets now" : `Resets in ${formatResetIn(ms)}`;
}

function Meter({ label, used, limit, note }: { label: string; used: number; limit: number; note?: string }) {
  const pct = Math.min(100, (used / Math.max(1, limit)) * 100);
  const full = used >= limit;
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
        <span className="font-semibold text-mist-100">{label}</span>
        <span className={full ? "font-semibold text-warning" : "text-mist-400"}>
          {Math.min(used, limit)} / {limit} used
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-navy-700" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={limit} aria-valuenow={Math.min(used, limit)}>
        <div className={`h-full rounded-full transition-[width] duration-700 ${full ? "bg-warning" : "bg-lime-400"}`} style={{ width: `${pct}%` }} />
      </div>
      {note ? <p className="mt-1 text-xs text-mist-500">{note}</p> : null}
    </div>
  );
}

export function PlanBadge({ plan }: { plan: UsageStatus["plan"] }) {
  return plan === "sprint" ? (
    <span className="rounded-full bg-lime-400 px-2.5 py-0.5 text-xs font-bold text-navy-900">Sprint</span>
  ) : (
    <span className="rounded-full bg-navy-700 px-2.5 py-0.5 text-xs font-bold text-mist-100">Free</span>
  );
}

/** Claude-style usage panel: current window, weekly cap, guards, bonus and Upgrade. */
export function UsageLimits({ usage }: { usage: UsageStatus }) {
  const now = useNow();
  const w = usage.window;
  const planEnds =
    usage.planUntil && now !== null ? `Sprint ends in ${formatResetIn(new Date(usage.planUntil).getTime() - now)}` : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <PlanBadge plan={usage.plan} />
          <span className="text-sm text-mist-300">{PLAN_LIMITS[usage.plan].name} plan</span>
        </div>
        {planEnds ? <span className="text-xs text-mist-400">{planEnds}</span> : null}
      </div>

      <Meter
        label={`Practice calls · ${w.hours}-hour window`}
        used={w.used.sessions}
        limit={w.limits.sessions}
        note={resetLabel(w.resetsAt, now)}
      />
      <Meter label="Practice calls · this week" used={usage.weekly.used} limit={usage.weekly.limit} note={resetLabel(usage.weekly.resetsAt, now, "7-day cap, starts with your first call")} />

      <div className="grid grid-cols-2 gap-4">
        <Meter label="Answers" used={w.used.answers} limit={w.limits.answers} />
        <Meter label="Listen-aloud" used={w.used.tts} limit={w.limits.tts} />
      </div>

      {usage.bonusSessions > 0 ? (
        <p className="rounded-2xl bg-lime-400/10 px-3 py-2 text-sm text-lime-300">
          🎁 {usage.bonusSessions} bonus {usage.bonusSessions === 1 ? "call" : "calls"} saved. Used when your window or week runs out.
        </p>
      ) : null}

      {usage.plan === "free" ? (
        <Link
          href="/upgrade"
          className="btn-sheen flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-lime-400 to-lime-300 px-4 py-3 text-navy-900 transition-transform active:scale-[0.99]"
        >
          <span>
            <span className="block font-display text-sm font-extrabold">Need more practice?</span>
            <span className="block text-xs font-medium text-navy-600">
              Sprint: {PLAN_LIMITS.sprint.window.sessions} calls every {w.hours} h, {PLAN_LIMITS.sprint.weeklySessions} a week
            </span>
          </span>
          <span className="rounded-full bg-navy-900 px-3 py-1.5 text-xs font-bold text-lime-300">Upgrade</span>
        </Link>
      ) : null}
    </div>
  );
}

/** True when the API refused because a usage limit was reached. */
export function isLimitError(err: unknown): boolean {
  return err instanceof ClientApiError && err.code === "limit_reached";
}

/** Shown when a usage limit is hit: the reset time (in the message) plus an Upgrade path. */
export function LimitNotice({ message }: { message: string }) {
  return (
    <div role="alert" className="rounded-2xl bg-warning/10 p-4 ring-1 ring-warning/40">
      <p className="flex items-center gap-2 font-display text-sm font-bold text-warning">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
        Usage limit reached
      </p>
      <p className="mt-1.5 text-sm text-mist-100">{message}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link href="/upgrade" className="btn-sheen rounded-full bg-lime-400 px-4 py-2 text-sm font-bold text-navy-900 hover:bg-lime-300">
          Upgrade
        </Link>
        <Link href="/profile#usage-h" className="rounded-full px-4 py-2 text-sm font-semibold text-mist-100 ring-1 ring-navy-600 hover:bg-navy-800">
          See my limits
        </Link>
      </div>
    </div>
  );
}
