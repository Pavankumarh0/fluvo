import "server-only";
import { FieldValue, type Timestamp } from "firebase-admin/firestore";
import type { RoleId } from "@/config/options";
import { adminDb } from "../firebase-admin";
import { ApiError, errors } from "../http";
import { ensureReferralCode } from "./referrals";
import { refs } from "./store";

/**
 * Public score cards. A user chooses to share a finished session; the card
 * shows only the score, role and number of answers (no name, no answers, no
 * transcript) plus their invite code. The id is random and unguessable.
 */

export interface ShareCard {
  id: string;
  score: number;
  role: RoleId | null;
  answered: number;
  code: string | null;
  createdAt: string | null;
}

const shareRef = (id: string) => adminDb().doc(`shares/${id}`);

export async function createShare(uid: string, sessionId: string): Promise<string> {
  const sessionRef = refs.session(uid, sessionId);
  const session = await sessionRef.get();
  if (!session.exists) throw errors.notFound("Practice session");
  const existing = session.get("shareId") as string | undefined;
  if (existing) return existing;

  const best = (session.get("bestScores") as Record<string, number> | undefined) ?? {};
  const values = Object.values(best).filter((v) => typeof v === "number");
  if (!values.length) throw new ApiError(409, "not_scored", "Finish and score at least one answer before sharing.");
  const score = typeof session.get("averageScore") === "number"
    ? (session.get("averageScore") as number)
    : Math.round(values.reduce((a, b) => a + b, 0) / values.length);

  const code = await ensureReferralCode(uid);
  const ref = adminDb().collection("shares").doc();
  await ref.set({
    uid,
    sessionId,
    score,
    role: (session.get("role") as RoleId | undefined) ?? null,
    answered: values.length,
    code,
    createdAt: FieldValue.serverTimestamp(),
  });
  await sessionRef.set({ shareId: ref.id }, { merge: true });
  return ref.id;
}

export async function readShare(id: string): Promise<ShareCard | null> {
  if (!/^[A-Za-z0-9]{10,40}$/.test(id)) return null;
  const snap = await shareRef(id).get();
  if (!snap.exists) return null;
  return {
    id,
    score: Math.max(0, Math.min(100, Number(snap.get("score")) || 0)),
    role: (snap.get("role") as RoleId | null) ?? null,
    answered: Number(snap.get("answered")) || 0,
    code: (snap.get("code") as string | undefined) ?? null,
    createdAt: (snap.get("createdAt") as Timestamp | undefined)?.toDate().toISOString() ?? null,
  };
}
