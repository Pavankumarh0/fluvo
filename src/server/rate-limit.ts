import "server-only";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { PLAN_LIMITS, formatResetIn, type PlanId } from "@/config/plans";
import type { UsageStatus } from "@/lib/types";
import { serverEnv } from "./env";
import { errors } from "./http";
import { adminDb } from "./firebase-admin";
import { dodoConfigured } from "./payments/dodo";

/* ------------------------------------------------------------------ */
/* Burst limiter (per instance, sliding window). Cheap first line of   */
/* defence; the Firestore daily quotas below are the durable limit.    */
/* ------------------------------------------------------------------ */

const windows = new Map<string, number[]>();

export function checkBurstLimit(uid: string): void {
  const now = Date.now();
  const windowMs = 60_000;
  const hits = (windows.get(uid) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= serverEnv.limits.requestsPerMinute) {
    windows.set(uid, hits);
    throw errors.rateLimited();
  }
  hits.push(now);
  windows.set(uid, hits);
  if (windows.size > 5000) {
    // Avoid unbounded growth on long-lived instances.
    for (const [k, v] of windows) if (!v.some((t) => now - t < windowMs)) windows.delete(k);
  }
}

/* ------------------------------------------------------------------ */
/* Durable per-user quotas, Claude-style: a usage window that opens on */
/* first use and resets N hours later, plus a rolling 7-day call cap.  */
/* Enforced in Firestore transactions; limits come from the plan.      */
/* ------------------------------------------------------------------ */

export type QuotaKind = "sessions" | "answers" | "tts";

/** Where a consumed unit came from: the plan's window allowance or earned bonus calls (sessions only). */
export type QuotaSource = "window" | "bonus";

export function utcDay(d = new Date()): string {
  return d.toISOString().slice(0, 10);
}

const WEEK_MS = 7 * 86_400_000;
const windowMs = () => serverEnv.limits.windowHours * 3_600_000;

interface WindowState {
  start: number | null;
  sessions: number;
  answers: number;
  tts: number;
  weekStart: number | null;
  weekSessions: number;
}

const count = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, v) : 0);
const millis = (v: unknown): number | null =>
  typeof v === "number" ? v : v instanceof Timestamp ? v.toMillis() : null;

/** The window/week as they stand at `now`: expired periods read as fresh. */
export function effectiveWindow(raw: Record<string, unknown> | undefined, now: number, winMs = windowMs()): WindowState {
  const start = millis(raw?.start);
  const weekStart = millis(raw?.weekStart);
  const wOpen = start !== null && now < start + winMs;
  const wkOpen = weekStart !== null && now < weekStart + WEEK_MS;
  return {
    start: wOpen ? start : null,
    sessions: wOpen ? count(raw?.sessions) : 0,
    answers: wOpen ? count(raw?.answers) : 0,
    tts: wOpen ? count(raw?.tts) : 0,
    weekStart: wkOpen ? weekStart : null,
    weekSessions: wkOpen ? count(raw?.weekSessions) : 0,
  };
}

/** The user's plan right now. A paid plan past its end date reads as free. */
export function activePlan(rawPlan: unknown, now: number): { id: PlanId; until: number | null } {
  const p = rawPlan as { id?: unknown; until?: unknown } | undefined;
  const until = millis(p?.until);
  if (p?.id === "sprint" && until !== null && until > now) return { id: "sprint", until };
  return { id: "free", until: null };
}

function limitMessage(kind: QuotaKind, plan: PlanId, resetsInMs: number, weekly: boolean): string {
  const when = `Resets in ${formatResetIn(resetsInMs)}.`;
  const upsell = plan === "free" ? " Upgrade to Interview Sprint for more." : "";
  const l = PLAN_LIMITS[plan];
  if (kind === "sessions") {
    return weekly
      ? `You've used this week's ${l.weeklySessions} practice calls. ${when}${upsell}`
      : `You've used your ${l.window.sessions} practice calls for this ${serverEnv.limits.windowHours}-hour window. ${when}${upsell}`;
  }
  if (kind === "answers") return `You've reached the answer limit for this window. Great effort! ${when}${upsell}`;
  return `You've reached the listen-aloud limit for now. You can still read the text on screen. ${when}`;
}

const windowRef = (uid: string) => adminDb().doc(`users/${uid}/usage/window`);

/**
 * Atomically consume one unit. Calls come from the window (bounded by the
 * weekly cap); once either runs out, earned bonus calls are spent instead.
 * Also enforces the optional global daily budget so a bug or abuse can't run
 * up an unbounded bill.
 */
export async function consumeQuota(uid: string, kind: QuotaKind): Promise<QuotaSource> {
  const db = adminDb();
  const wRef = windowRef(uid);
  const profileRef = db.doc(`users/${uid}`);
  const globalRef = db.doc(`usageDaily/${utcDay()}`);

  return db.runTransaction(async (tx) => {
    const [wSnap, globalSnap, profileSnap] = await Promise.all([tx.get(wRef), tx.get(globalRef), tx.get(profileRef)]);

    const budget = serverEnv.limits.globalDailyBudgetUsd;
    const spent = (globalSnap.get("costUsd") as number | undefined) ?? 0;
    if (budget > 0 && spent >= budget) {
      console.warn(`[quota] global daily budget reached (${spent.toFixed(4)} USD)`);
      throw errors.budget("Practice is paused for a few hours because of high demand. Please try again later.");
    }

    const now = Date.now();
    const winMs = windowMs();
    const plan = activePlan(profileSnap.get("plan"), now);
    const limits = PLAN_LIMITS[plan.id];
    const w = effectiveWindow(wSnap.data(), now, winMs);
    const write = (next: WindowState) =>
      tx.set(wRef, { ...next, updatedAt: FieldValue.serverTimestamp() });

    if (kind === "sessions") {
      const windowFull = w.sessions >= limits.window.sessions;
      const weekFull = w.weekSessions >= limits.weeklySessions;
      if (!windowFull && !weekFull) {
        write({ ...w, start: w.start ?? now, sessions: w.sessions + 1, weekStart: w.weekStart ?? now, weekSessions: w.weekSessions + 1 });
        return "window" as const;
      }
      const bonus = count(profileSnap.get("bonusSessions"));
      if (bonus > 0) {
        tx.set(profileRef, { bonusSessions: FieldValue.increment(-1) }, { merge: true });
        return "bonus" as const;
      }
      const resetsIn = weekFull ? (w.weekStart ?? now) + WEEK_MS - now : (w.start ?? now) + winMs - now;
      throw errors.quota(limitMessage(kind, plan.id, resetsIn, weekFull && !windowFull));
    }

    if (w[kind] < limits.window[kind]) {
      write({ ...w, start: w.start ?? now, [kind]: w[kind] + 1 });
      return "window" as const;
    }
    throw errors.quota(limitMessage(kind, plan.id, (w.start ?? now) + winMs - now, false));
  });
}

/** Give a unit back when the operation failed for reasons outside the user's control. */
export async function refundQuota(uid: string, kind: QuotaKind, source: QuotaSource = "window"): Promise<void> {
  try {
    const db = adminDb();
    if (source === "bonus") {
      await db.doc(`users/${uid}`).set({ bonusSessions: FieldValue.increment(1) }, { merge: true });
      return;
    }
    const wRef = windowRef(uid);
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(wRef);
      const w = effectiveWindow(snap.data(), Date.now());
      if (w.start === null || w[kind] <= 0) return; // the window already reset
      const next = { ...w, [kind]: w[kind] - 1 };
      if (kind === "sessions" && w.weekSessions > 0) next.weekSessions = w.weekSessions - 1;
      tx.set(wRef, { ...next, updatedAt: FieldValue.serverTimestamp() });
    });
  } catch (err) {
    console.warn("[quota] refund failed:", err instanceof Error ? err.message : err);
  }
}

const iso = (ms: number | null) => (ms === null ? null : new Date(ms).toISOString());

export async function getUsage(uid: string): Promise<UsageStatus> {
  const [snap, profile] = await Promise.all([windowRef(uid).get(), adminDb().doc(`users/${uid}`).get()]);
  const now = Date.now();
  const winMs = windowMs();
  const plan = activePlan(profile.get("plan"), now);
  const limits = PLAN_LIMITS[plan.id];
  const w = effectiveWindow(snap.data(), now, winMs);
  return {
    plan: plan.id,
    planUntil: iso(plan.until),
    window: {
      hours: serverEnv.limits.windowHours,
      startedAt: iso(w.start),
      resetsAt: iso(w.start === null ? null : w.start + winMs),
      limits: { ...limits.window },
      used: { sessions: w.sessions, answers: w.answers, tts: w.tts },
    },
    weekly: {
      limit: limits.weeklySessions,
      used: w.weekSessions,
      resetsAt: iso(w.weekStart === null ? null : w.weekStart + WEEK_MS),
    },
    bonusSessions: count(profile.get("bonusSessions")),
    upgradeInterest: Boolean(profile.get("upgradeInterest")),
    paymentsLive: dodoConfigured(),
  };
}
