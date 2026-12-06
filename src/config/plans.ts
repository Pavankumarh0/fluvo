/**
 * Usage limits per plan, Claude-style: a rolling usage window that opens on
 * first use and resets a few hours later, plus a weekly cap on calls so heavy
 * use can't run up costs. Bonus calls (from referrals) are spent only after
 * the window or weekly allowance runs out.
 *
 * Answers and listen-aloud limits are abuse guards: a normal call (3–5
 * questions plus follow-ups) never comes close to them.
 *
 * Safe to import from client and server code (no secrets here).
 */

export type PlanId = "free" | "sprint";

export interface PlanLimits {
  id: PlanId;
  name: string;
  /** Per usage window. */
  window: { sessions: number; answers: number; tts: number };
  /** Practice calls per rolling 7 days. */
  weeklySessions: number;
}

export const PLAN_LIMITS: Record<PlanId, PlanLimits> = {
  free: {
    id: "free",
    name: "Free",
    window: { sessions: 2, answers: 24, tts: 40 },
    weeklySessions: 8,
  },
  sprint: {
    id: "sprint",
    name: "Interview Sprint",
    window: { sessions: 4, answers: 60, tts: 100 },
    weeklySessions: 20,
  },
};

/** Default window length in hours (server may override with LIMIT_WINDOW_HOURS). */
export const DEFAULT_WINDOW_HOURS = 5;

export const SPRINT_OFFER = { price: "₹99", days: 14 } as const;

/** "3 h 12 m", "45 m", "2 d 4 h" — for "resets in …" labels. */
export function formatResetIn(ms: number): string {
  const totalMin = Math.max(1, Math.ceil(ms / 60_000));
  const d = Math.floor(totalMin / 1440);
  const h = Math.floor((totalMin % 1440) / 60);
  const m = totalMin % 60;
  if (d > 0) return h > 0 ? `${d} d ${h} h` : `${d} d`;
  if (h > 0) return m > 0 ? `${h} h ${m} m` : `${h} h`;
  return `${m} m`;
}
