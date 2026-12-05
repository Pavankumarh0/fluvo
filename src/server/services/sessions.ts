import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import type { InterviewTypeId, RoleId } from "@/config/options";
import type { SessionDetail, SessionSummary } from "@/lib/types";
import { errors } from "../http";
import { consumeQuota, refundQuota } from "../rate-limit";
import { pickQuestions } from "./questions";
import { refs, toAttempt, toSessionDetail, toSessionSummary } from "./store";

const RECENT_QUESTIONS_KEEP = 40;

export async function createSession(
  uid: string,
  input: { role: RoleId; interviewType: InterviewTypeId; questionCount: number },
): Promise<SessionDetail> {
  await consumeQuota(uid, "sessions");
  try {
    const userSnap = await refs.user(uid).get();
    const recent = (userSnap.get("recentQuestionIds") as string[] | undefined) ?? [];
    const questions = await pickQuestions(input.role, input.interviewType, input.questionCount, recent);
    if (!questions.length) throw errors.badRequest("No questions are available for this selection.");

    const ref = refs.sessions(uid).doc();
    await ref.set({
      role: input.role,
      interviewType: input.interviewType,
      questionCount: questions.length,
      questions,
      status: "active",
      answeredQuestionIds: [],
      bestScores: {},
      averageScore: null,
      createdAt: FieldValue.serverTimestamp(),
      completedAt: null,
    });
    await refs.user(uid).set(
      { recentQuestionIds: [...questions.map((q) => q.id), ...recent].slice(0, RECENT_QUESTIONS_KEEP) },
      { merge: true },
    );
    return toSessionDetail(await ref.get(), []);
  } catch (err) {
    await refundQuota(uid, "sessions");
    throw err;
  }
}

export async function listSessions(uid: string, limit = 30): Promise<SessionSummary[]> {
  const snap = await refs.sessions(uid).orderBy("createdAt", "desc").limit(limit).get();
  return snap.docs.map(toSessionSummary);
}

export async function getSession(uid: string, sid: string): Promise<SessionDetail> {
  const snap = await refs.session(uid, sid).get();
  if (!snap.exists) throw errors.notFound("Practice session");
  const attempts = await refs.attempts(uid, sid).orderBy("createdAt", "asc").get();
  return toSessionDetail(snap, attempts.docs.map(toAttempt));
}

export async function completeSession(uid: string, sid: string): Promise<SessionSummary> {
  const ref = refs.session(uid, sid);
  const snap = await ref.get();
  if (!snap.exists) throw errors.notFound("Practice session");
  if (snap.get("status") !== "completed") {
    await ref.update({ status: "completed", completedAt: FieldValue.serverTimestamp() });
  }
  return toSessionSummary(await ref.get());
}
