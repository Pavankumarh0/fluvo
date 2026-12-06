import "server-only";
import { randomInt } from "node:crypto";
import { FieldValue, type Timestamp } from "firebase-admin/firestore";
import { REFERRAL, REFERRAL_ALPHABET, REFERRAL_CODE_RE } from "@/config/referral";
import { adminDb } from "../firebase-admin";
import { ApiError } from "../http";
import { refs } from "./store";

/**
 * Invite-a-friend rewards. Each user gets a short code. A new user who signs up
 * through it is linked to the inviter; once they finish their first practice
 * call, both earn bonus practice calls (capped per inviter). Only the uid link
 * is stored, never contact details.
 */

const codeRef = (code: string) => adminDb().doc(`referralCodes/${code}`);

function newCode(): string {
  return Array.from({ length: 6 }, () => REFERRAL_ALPHABET[randomInt(REFERRAL_ALPHABET.length)]).join("");
}

export async function ensureReferralCode(uid: string): Promise<string> {
  const user = await refs.user(uid).get();
  const existing = user.get("referralCode") as string | undefined;
  if (existing) return existing;
  for (let i = 0; i < 6; i++) {
    const code = newCode();
    try {
      await codeRef(code).create({ uid, createdAt: FieldValue.serverTimestamp() });
    } catch {
      continue; // taken: try another
    }
    await refs.user(uid).set({ referralCode: code }, { merge: true });
    return code;
  }
  throw new ApiError(503, "unavailable", "Couldn't create your invite link. Please try again.");
}

export interface ReferralSummary {
  code: string;
  joined: number;
  rewarded: number;
  bonusSessions: number;
}

export async function referralSummary(uid: string): Promise<ReferralSummary> {
  const code = await ensureReferralCode(uid);
  const [user, joined] = await Promise.all([
    refs.user(uid).get(),
    adminDb().collection("users").where("referredBy", "==", uid).count().get(),
  ]);
  return {
    code,
    joined: joined.data().count,
    rewarded: (user.get("referralRewards") as number | undefined) ?? 0,
    bonusSessions: Math.max(0, (user.get("bonusSessions") as number | undefined) ?? 0),
  };
}

export type ClaimResult = "linked" | "already" | "own_code" | "invalid" | "too_late" | "not_ready";

/** Link a new user to the friend who invited them. Safe to call more than once. */
export async function claimReferral(uid: string, rawCode: string): Promise<ClaimResult> {
  const code = rawCode.trim().toUpperCase();
  if (!REFERRAL_CODE_RE.test(code)) return "invalid";
  const db = adminDb();
  return db.runTransaction(async (tx) => {
    const [user, codeSnap] = await Promise.all([tx.get(refs.user(uid)), tx.get(codeRef(code))]);
    if (!user.exists) return "not_ready"; // profile not created yet: try again later
    if (user.get("referredBy")) return "already";
    if (!codeSnap.exists) return "invalid";
    const inviter = codeSnap.get("uid") as string;
    if (inviter === uid) return "own_code";
    const created = (user.get("createdAt") as Timestamp | undefined)?.toMillis?.() ?? Date.now();
    if (Date.now() - created > REFERRAL.claimWindowDays * 86_400_000) return "too_late";
    tx.set(refs.user(uid), { referredBy: inviter, referredAt: FieldValue.serverTimestamp() }, { merge: true });
    return "linked";
  });
}

/** After a referred user's first real practice call, reward both people (once). */
export async function rewardReferral(uid: string): Promise<void> {
  const db = adminDb();
  await db.runTransaction(async (tx) => {
    const user = await tx.get(refs.user(uid));
    const inviter = user.get("referredBy") as string | undefined;
    if (!inviter || user.get("referralRewarded")) return;
    const inviterSnap = await tx.get(refs.user(inviter));
    const rewarded = (inviterSnap.get("referralRewards") as number | undefined) ?? 0;
    tx.set(refs.user(uid), { referralRewarded: true, bonusSessions: FieldValue.increment(REFERRAL.friendBonus) }, { merge: true });
    if (inviterSnap.exists && rewarded < REFERRAL.maxRewarded) {
      tx.set(
        refs.user(inviter),
        { referralRewards: FieldValue.increment(1), bonusSessions: FieldValue.increment(REFERRAL.inviterBonus) },
        { merge: true },
      );
    }
  });
}
