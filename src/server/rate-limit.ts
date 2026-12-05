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

/**
 * Atomically consume one unit of a daily quota. Also enforces the optional
 * global daily budget so a bug or abuse can't run up an unbounded bill.
 */
export async function consumeQuota(uid: string, kind: QuotaKind): Promise<void> {
  const db = adminDb();
  const day = utcDay();
  const userRef = db.doc(`users/${uid}/usage/${day}`);
  const globalRef = db.doc(`usageDaily/${day}`);
  const limit = quotaLimits()[kind];

  await db.runTransaction(async (tx) => {
    const [userSnap, globalSnap] = await Promise.all([tx.get(userRef), tx.get(globalRef)]);
    const used = (userSnap.get(kind) as number | undefined) ?? 0;
    if (used >= limit) throw errors.quota(QUOTA_MESSAGES[kind]);

    const budget = serverEnv.limits.globalDailyBudgetUsd;
    const spent = (globalSnap.get("costUsd") as number | undefined) ?? 0;
    if (budget > 0 && spent >= budget) {
      console.warn(`[quota] global daily budget reached (${spent.toFixed(4)} USD)`);
      throw errors.quota("Practice is temporarily paused because of high demand. Please try again tomorrow.");
    }
    tx.set(userRef, { [kind]: FieldValue.increment(1), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  });
}

/** Give a unit back when the operation failed for reasons outside the user's control. */
export async function refundQuota(uid: string, kind: QuotaKind): Promise<void> {
  try {
    await adminDb()
      .doc(`users/${uid}/usage/${utcDay()}`)
      .set({ [kind]: FieldValue.increment(-1) }, { merge: true });
  } catch (err) {
    console.warn("[quota] refund failed:", err instanceof Error ? err.message : err);
  }
}

export async function getUsage(uid: string) {
  const day = utcDay();
  const snap = await adminDb().doc(`users/${uid}/usage/${day}`).get();
  return {
    date: day,
    limits: quotaLimits(),
    used: {
      sessions: Math.max(0, (snap.get("sessions") as number | undefined) ?? 0),
      answers: Math.max(0, (snap.get("answers") as number | undefined) ?? 0),
      tts: Math.max(0, (snap.get("tts") as number | undefined) ?? 0),
    },
  };
}
