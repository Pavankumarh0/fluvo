import "server-only";
import { createHash } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { lineText } from "@/config/interviewer";
import { EXPERIENCE_LEVELS, ROLES, labelFor, type RoleId } from "@/config/options";
import type { Attempt, Question } from "@/lib/types";
import { llm, tts } from "../providers";
import { INTERVIEWER_SCHEMA, INTERVIEWER_SYSTEM, interviewerUserPrompt } from "../prompts";
import { consumeQuota, refundQuota } from "../rate-limit";
import { synthText } from "./speech";
import { refs } from "./store";

/**
 * Live, adaptive interview turns. After each answer the interviewer reacts to
 * what the candidate actually said and either digs deeper (a follow-up built
 * on their words) or moves to the next planned topic. Her reply is generated
 * server-side, stored on the session, and synthesised in the same request so
 * the call never waits on an extra round trip.
 */

export type NextAction = "follow_up" | "next" | "end";

export interface NextTurn {
  action: NextAction;
  /** Everything she says this turn (caption): reaction + question or closing line. */
  text: string;
  /** Her reaction to the answer alone ("" if none). */
  reaction: string;
  /** The question now on the floor (null when the interview ends). */
  question: Question | null;
  /**
   * Base64 audio of the reaction only; null if none or speech failed. The
   * browser plays the question (TTS by id, cached) or closing line right after,
   * so only the short reaction is synthesised while the candidate waits.
   */
  audio: string[] | null;
  mimeType: string | null;
}

const MAX_ANSWER_CHARS = 700;
const MAX_TURNS_IN_PROMPT = 6;

const replySchema = z.object({
  reaction: z.string(),
  follow_up: z.boolean(),
  follow_up_question: z.string(),
  follow_up_tip: z.string(),
});

function clip(text: string, max: number): string {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max)}…` : t;
}

/** Follow-ups allowed per planned question: deeper conversations for shorter interviews. */
export function followUpBudget(plannedCount: number): number {
  return plannedCount <= 3 ? 2 : 1;
}

/** Decide the next move from the session state (pure; unit-tested). */
export function planNext(questions: Question[], currentId: string) {
  const planned = questions.filter((q) => !q.followUpOf);
  const current = questions.find((q) => q.id === currentId);
  const topicId = current?.followUpOf ?? currentId;
  const topicIndex = planned.findIndex((q) => q.id === topicId);
  const followUpsSoFar = questions.filter((q) => q.followUpOf === topicId).length;
  const nextPlanned = topicIndex >= 0 ? (planned[topicIndex + 1] ?? null) : null;
  return {
    topicId,
    nextPlanned,
    followUpAllowed: topicIndex >= 0 && followUpsSoFar < followUpBudget(planned.length),
  };
}

function cleanSentence(s: string, maxWords: number): string {
  const words = s.replace(/\s+/g, " ").trim().split(" ").filter(Boolean).slice(0, maxWords);
  let out = words.join(" ");
  if (out && !/[.!?]$/.test(out)) out += ".";
  return out;
}

export async function nextTurn(uid: string, sessionId: string, attempt: Attempt): Promise<NextTurn> {
  const sessionRef = refs.session(uid, sessionId);
  const [sessionSnap, userSnap, attemptsSnap] = await Promise.all([
    sessionRef.get(),
    refs.user(uid).get(),
    refs.attempts(uid, sessionId).orderBy("createdAt", "asc").get(),
  ]);
  const questions = (sessionSnap.get("questions") as Question[] | undefined) ?? [];
  const role = sessionSnap.get("role") as RoleId | undefined;

  // Idempotent: a retried request for the same answer gets the same reply.
  const saved = sessionSnap.get(`nextByAttempt.${attempt.id}`) as Omit<NextTurn, "audio" | "mimeType"> | undefined;
  if (saved) return { ...saved, reaction: saved.reaction ?? "", ...(await voice(uid, saved.reaction ?? "")) };

  const plan = planNext(questions, attempt.questionId);

  // Latest answer per question, in the order they were answered; this answer is always last.
  const latest = new Map<string, string>();
  for (const d of attemptsSnap.docs) {
    const qid = d.get("questionId") as string;
    latest.delete(qid); // re-insert so a re-answered question moves to its newest position
    latest.set(qid, d.get("transcript") as string);
  }
  latest.delete(attempt.questionId);
  latest.set(attempt.questionId, attempt.transcript ?? "");
  const textOf = new Map(questions.map((q) => [q.id, q.text]));
  const turns = [...latest]
    .filter(([qid]) => textOf.has(qid))
    .map(([qid, answer]) => ({ question: textOf.get(qid)!, answer: clip(answer ?? "", MAX_ANSWER_CHARS) }))
    .slice(-MAX_TURNS_IN_PROMPT);

  let reaction = "";
  let followUp: Question | null = null;
  const t0 = Date.now();
  try {
    const result = await llm().completeJson({
      operation: "conversation",
      system: INTERVIEWER_SYSTEM,
      user: interviewerUserPrompt({
        roleLabel: labelFor(ROLES, role ?? ""),
        experienceLabel: labelFor(EXPERIENCE_LEVELS, userSnap.get("experience")),
        turns,
        followUpAllowed: plan.followUpAllowed,
        nextQuestion: plan.nextPlanned?.text ?? null,
      }),
      schemaName: "interviewer_turn",
      schema: INTERVIEWER_SCHEMA,
      maxOutputTokens: 300,
      reasoningEffort: "none",
      uid,
    });
    const reply = replySchema.parse(result.data);
    reaction = cleanSentence(reply.reaction, 22);
    const asked = new Set(questions.map((q) => q.text.trim().toLowerCase()));
    const fq = cleanSentence(reply.follow_up_question, 26).replace(/\.$/, "?");
    if (plan.followUpAllowed && reply.follow_up && fq.length > 8 && !asked.has(fq.toLowerCase())) {
      followUp = {
        id: `f${createHash("sha1").update(`${attempt.id}:${fq}`).digest("hex").slice(0, 15)}`,
        text: fq,
        tip: cleanSentence(reply.follow_up_tip, 30) || "Give one specific example and say what you personally did.",
        followUpOf: plan.topicId,
      };
    }
  } catch (err) {
    // The call must go on: fall back to the planned script with no reaction.
    console.warn("[conversation] reply failed:", err instanceof Error ? err.message : err);
  }

  let action: NextAction;
  let question: Question | null;
  let text: string;
  if (followUp) {
    action = "follow_up";
    question = followUp;
    text = `${reaction} ${followUp.text}`;
  } else if (plan.nextPlanned) {
    action = "next";
    question = plan.nextPlanned;
    text = `${reaction} ${plan.nextPlanned.text}`;
  } else {
    action = "end";
    question = null;
    text = `${reaction} ${lineText("outro", role)}`;
  }
  text = text.trim();

  const record = { action, text, reaction, question };
  // Save and speak in parallel: the call is waiting on the audio, not the write.
  const t1 = Date.now();
  const [, spoken] = await Promise.all([
    sessionRef.update({
      [`nextByAttempt.${attempt.id}`]: record,
      ...(followUp ? { questions: FieldValue.arrayUnion(followUp), questionCount: FieldValue.increment(1) } : {}),
    }),
    voice(uid, reaction),
  ]);
  console.info(`[conversation] ${action} llm=${t1 - t0}ms save+tts=${Date.now() - t1}ms chars=${text.length}`);
  return { ...record, ...spoken };
}

/** Synthesise her reaction (personal, never reused, so not cached). One TTS quota unit per reply. */
async function voice(uid: string, reaction: string): Promise<{ audio: string[] | null; mimeType: string | null }> {
  const provider = tts();
  if (!provider.isConfigured() || !reaction.trim()) return { audio: null, mimeType: null };
  try {
    await consumeQuota(uid, "tts");
  } catch {
    return { audio: null, mimeType: null };
  }
  try {
    const clip = await synthText(uid, reaction, { cache: false });
    return { audio: [clip.toString("base64")], mimeType: "audio/mpeg" };
  } catch (err) {
    await refundQuota(uid, "tts");
    console.warn("[conversation] speech failed:", err instanceof Error ? err.message : err);
    return { audio: null, mimeType: null };
  }
}
