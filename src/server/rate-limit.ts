import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { serverEnv } from "./env";
import { errors } from "./http";
import { adminDb } from "./firebase-admin";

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
/* Durable per-user daily quotas, enforced in a Firestore transaction. */
/* ------------------------------------------------------------------ */

export type QuotaKind = "sessions" | "answers" | "tts";

export function utcDay(d = new Date()): string {
  return d.toISOString().slice(0, 10);
}

export function quotaLimits() {
  return {
    sessions: serverEnv.limits.sessionsPerDay,
    answers: serverEnv.limits.answersPerDay,
    tts: serverEnv.limits.ttsPerDay,
  };
}

const QUOTA_MESSAGES: Record<QuotaKind, string> = {
  sessions: "You've reached today's practice-session limit. Come back tomorrow for more!",
  answers: "You've reached today's answer limit. Great effort — rest your voice and continue tomorrow.",
  tts: "You've reached today's listen-aloud limit. You can still read the text on screen.",
};

/** Where a consumed unit came from: today's free allowance or earned bonus calls (sessions only). */
export type QuotaSource = "daily" | "bonus";

/**
 * Atomically consume one unit of a daily quota. Once today's free sessions are
 * used, earned bonus calls (from referrals) are spent instead. Also enforces
 * the optional global daily budget so a bug or abuse can't run up an unbounded bill.
 */
export async function consumeQuota(uid: string, kind: QuotaKind): Promise<QuotaSource> {
  const db = adminDb();
  const day = utcDay();
  const usageRef = db.doc(`users/${uid}/usage/${day}`);
  const profileRef = db.doc(`users/${uid}`);
  const globalRef = db.doc(`usageDaily/${day}`);
  const limit = quotaLimits()[kind];

  return db.runTransaction(async (tx) => {
    const [usageSnap, globalSnap, profileSnap] = await Promise.all([
      tx.get(usageRef),
      tx.get(globalRef),
      kind === "sessions" ? tx.get(profileRef) : Promise.resolve(null),
    ]);

    const budget = serverEnv.limits.globalDailyBudgetUsd;
    const spent = (globalSnap.get("costUsd") as number | undefined) ?? 0;
    if (budget > 0 && spent >= budget) {
      console.warn(`[quota] global daily budget reached (${spent.toFixed(4)} USD)`);
      throw errors.quota("Practice is temporarily paused because of high demand. Please try again tomorrow.");
    }

    const used = (usageSnap.get(kind) as number | undefined) ?? 0;
    if (used < limit) {
      tx.set(usageRef, { [kind]: FieldValue.increment(1), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
      return "daily" as const;
    }
    const bonus = (profileSnap?.get("bonusSessions") as number | undefined) ?? 0;
    if (kind === "sessions" && bonus > 0) {
      tx.set(profileRef, { bonusSessions: FieldValue.increment(-1) }, { merge: true });
      return "bonus" as const;
    }
    throw errors.quota(QUOTA_MESSAGES[kind]);
  });
}

/** Give a unit back when the operation failed for reasons outside the user's control. */
export async function refundQuota(uid: string, kind: QuotaKind, source: QuotaSource = "daily"): Promise<void> {
  try {
    const db = adminDb();
    if (source === "bonus") await db.doc(`users/${uid}`).set({ bonusSessions: FieldValue.increment(1) }, { merge: true });
    else await db.doc(`users/${uid}/usage/${utcDay()}`).set({ [kind]: FieldValue.increment(-1) }, { merge: true });
  } catch (err) {
    console.warn("[quota] refund failed:", err instanceof Error ? err.message : err);
  }
}

export async function getUsage(uid: string) {
  const day = utcDay();
  const [snap, profile] = await Promise.all([adminDb().doc(`users/${uid}/usage/${day}`).get(), adminDb().doc(`users/${uid}`).get()]);
  return {
    date: day,
    limits: quotaLimits(),
    bonusSessions: Math.max(0, (profile.get("bonusSessions") as number | undefined) ?? 0),
    used: {
      sessions: Math.max(0, (snap.get("sessions") as number | undefined) ?? 0),
      answers: Math.max(0, (snap.get("answers") as number | undefined) ?? 0),
      tts: Math.max(0, (snap.get("tts") as number | undefined) ?? 0),
    },
  };
}
