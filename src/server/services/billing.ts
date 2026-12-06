import "server-only";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import type { PlanId } from "@/config/plans";
import { adminDb } from "../firebase-admin";
import { refs } from "./store";

/**
 * Plan entitlements. Payments are not wired up yet: `grantPlan` is what a
 * verified payment webhook (e.g. Razorpay `payment.captured`) should call.
 * Never call it from a route the browser can reach without verifying payment.
 */
export async function grantPlan(uid: string, plan: Exclude<PlanId, "free">, days: number): Promise<Date> {
  const ref = refs.user(uid);
  return adminDb().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const current = snap.get("plan") as { id?: string; until?: Timestamp } | undefined;
    const now = Date.now();
    // Buying again while active extends the current plan instead of resetting it.
    const from = current?.id === plan && current.until && current.until.toMillis() > now ? current.until.toMillis() : now;
    const until = new Date(from + days * 86_400_000);
    tx.set(ref, { plan: { id: plan, until: Timestamp.fromDate(until) } }, { merge: true });
    return until;
  });
}

/** Records only that the user wants a paid plan, and when. Nothing else is stored. */
export async function recordUpgradeInterest(uid: string, plan: Exclude<PlanId, "free">): Promise<void> {
  await refs.user(uid).set({ upgradeInterest: { plan, at: FieldValue.serverTimestamp() } }, { merge: true });
}
