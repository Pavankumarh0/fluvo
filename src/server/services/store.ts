import { orderQuestions } from "@/lib/question-order";
import "server-only";
import type { DocumentSnapshot, Timestamp } from "firebase-admin/firestore";
import type { Attempt, Profile, Question, SessionDetail, SessionSummary } from "@/lib/types";
import { adminDb } from "../firebase-admin";

/**
 * Firestore layout (all private user data lives under users/{uid}):
 *
 *   users/{uid}                              profile + recentQuestionIds
 *   users/{uid}/sessions/{sid}               practice session (questions embedded)
 *   users/{uid}/sessions/{sid}/attempts/{a}  answer attempt + its evaluation (1:1, embedded)
 *   users/{uid}/stats/summary                running progress aggregates (cheap progress reads)
 *   users/{uid}/usage/{yyyy-mm-dd}           daily quota counters + cost
 *   questionBank/{role}__{hr|role}           shared, AI-generated question pools (server only)
 *   usageDaily/{yyyy-mm-dd}, usageLog/{id}   cost observability (server only)
 *
 * Audio: Storage users/{uid}/answers/{sid}/{attemptId}.wav (private),
 *        tts-cache/{sha256}.mp3 (server only).
 */

export const refs = {
  user: (uid: string) => adminDb().doc(`users/${uid}`),
  sessions: (uid: string) => adminDb().collection(`users/${uid}/sessions`),
  session: (uid: string, sid: string) => adminDb().doc(`users/${uid}/sessions/${sid}`),
  attempts: (uid: string, sid: string) => adminDb().collection(`users/${uid}/sessions/${sid}/attempts`),
  attempt: (uid: string, sid: string, aid: string) => adminDb().doc(`users/${uid}/sessions/${sid}/attempts/${aid}`),
  stats: (uid: string) => adminDb().doc(`users/${uid}/stats/summary`),
};

export const audioPath = (uid: string, sid: string, aid: string) => `users/${uid}/answers/${sid}/${aid}.wav`;

/** Firestore document IDs from the client are validated before use in paths. */
export function safeId(id: unknown): string | null {
  return typeof id === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(id) ? id : null;
}

export function iso(ts: unknown): string | null {
  if (!ts) return null;
  if (typeof (ts as Timestamp).toDate === "function") return (ts as Timestamp).toDate().toISOString();
  return null;
}

export function toProfile(snap: DocumentSnapshot): Profile {
  return {
    displayName: (snap.get("displayName") as string | undefined) ?? null,
    role: snap.get("role") ?? null,
    experience: snap.get("experience") ?? null,
    difficulty: snap.get("difficulty") ?? null,
    onboarded: Boolean(snap.get("onboarded")),
    createdAt: iso(snap.get("createdAt")),
  };
}

export function toSessionSummary(snap: DocumentSnapshot): SessionSummary {
  const d = snap.data() ?? {};
  return {
    id: snap.id,
    role: d.role,
    interviewType: d.interviewType,
    questionCount: d.questionCount ?? (d.questions?.length || 0),
    answeredCount: (d.answeredQuestionIds as string[] | undefined)?.length ?? 0,
    status: d.status ?? "active",
    averageScore: typeof d.averageScore === "number" ? d.averageScore : null,
    createdAt: iso(d.createdAt) ?? new Date(0).toISOString(),
    completedAt: iso(d.completedAt),
  };
}

export function toAttempt(snap: DocumentSnapshot): Attempt {
  const d = snap.data() ?? {};
  return {
    id: snap.id,
    sessionId: d.sessionId,
    questionId: d.questionId,
    questionText: d.questionText,
    attemptNumber: d.attemptNumber ?? 1,
    durationSec: d.durationSec ?? 0,
    wordsPerMinute: d.wordsPerMinute ?? null,
    transcript: d.transcript ?? "",
    detectedLanguage: d.detectedLanguage ?? null,
    status: d.status ?? "transcribed",
    evaluation: d.evaluation ?? null,
    hasAudio: Boolean(d.audioPath),
    createdAt: iso(d.createdAt) ?? new Date(0).toISOString(),
  };
}

export function toSessionDetail(snap: DocumentSnapshot, attempts: Attempt[]): SessionDetail {
  return {
    ...toSessionSummary(snap),
    questions: orderQuestions((snap.get("questions") as Question[] | undefined) ?? []),
    attempts,
  };
}
