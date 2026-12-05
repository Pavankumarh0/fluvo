import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { EXPERIENCE_LEVELS, FOCUS_AREA_IDS, RECORDING, ROLES, labelFor, type FocusAreaId } from "@/config/options";
import type { Attempt, Evaluation, Question, Scores } from "@/lib/types";
import { AudioFormatError, parseWav, speechRatio } from "../audio/wav";
import { serverEnv } from "../env";
import { adminBucket, hasBucket } from "../firebase-admin";
import { ApiError, errors } from "../http";
import { llm, stt } from "../providers";
import { EVALUATION_SCHEMA, EVALUATION_SYSTEM, evaluationUserPrompt } from "../prompts";
import { consumeQuota, refundQuota, utcDay } from "../rate-limit";
import { ProviderError } from "../retry";
import { audioPath, refs, toAttempt } from "./store";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MIN_WORDS = 3;
const MAX_EVAL_TRIES = 3;
const TREND_KEEP = 60;

function countWords(text: string): number {
  return text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

/* ------------------------------------------------------------------ */
/* Submit + transcribe                                                 */
/* ------------------------------------------------------------------ */

export async function submitAnswer(
  uid: string,
  input: { sessionId: string; questionId: string; wav: Buffer },
): Promise<Attempt> {
  const sessionSnap = await refs.session(uid, input.sessionId).get();
  if (!sessionSnap.exists) throw errors.notFound("Practice session");
  const question = ((sessionSnap.get("questions") as Question[]) ?? []).find((q) => q.id === input.questionId);
  if (!question) throw errors.notFound("Question");

  // Validate audio before spending anything.
  let audio;
  try {
    audio = parseWav(input.wav);
  } catch (err) {
    if (err instanceof AudioFormatError) {
      throw new ApiError(415, "unsupported_audio", "This audio format isn't supported. Please record again in the app.");
    }
    throw err;
  }
  if (audio.durationSec < RECORDING.minSeconds - 0.25) {
    throw new ApiError(422, "too_short", `Your recording is under ${RECORDING.minSeconds} seconds. Try giving a fuller answer.`);
  }
  if (audio.durationSec > RECORDING.maxSeconds + 2) {
    throw new ApiError(422, "too_long", `Answers can be up to ${RECORDING.maxSeconds / 60} minutes long.`);
  }
  if (speechRatio(audio) < 0.04) {
    throw new ApiError(422, "silent", "We couldn't hear anything. Check your microphone and try again.");
  }

  const provider = stt();
  if (!provider.isConfigured()) throw errors.notConfigured("Speech-to-text");

  await consumeQuota(uid, "answers");

  const attemptRef = refs.attempts(uid, input.sessionId).doc();
  // Recordings are kept only when a Storage bucket is configured; otherwise
  // audio is used for transcription and then discarded.
  const path = hasBucket() ? audioPath(uid, input.sessionId, attemptRef.id) : null;
  const file = path ? adminBucket().file(path) : null;

  try {
    // Upload (private, no public URL/token) in parallel with transcription.
    // Wait for both to settle so cleanup below never races an in-flight upload.
    const [saved, transcribed] = await Promise.allSettled([
      file
        ? file.save(input.wav, { contentType: "audio/wav", resumable: false, metadata: { cacheControl: "private, max-age=0" } })
        : Promise.resolve(),
      provider.transcribeWav(input.wav, { uid }),
    ]);
    if (transcribed.status === "rejected") throw transcribed.reason;
    if (saved.status === "rejected") throw saved.reason;
    const result = transcribed.value;

    const transcript = result.transcript.trim();
    const words = countWords(transcript);
    if (words < MIN_WORDS) {
      throw new ApiError(
        422,
        words === 0 ? "empty_transcript" : "too_few_words",
        words === 0
          ? "We couldn't make out any words. Try speaking a little louder and closer to the mic."
          : "That answer was too short to evaluate. Aim for at least 30 seconds.",
      );
    }

    const previous = await refs
      .attempts(uid, input.sessionId)
      .where("questionId", "==", input.questionId)
      .count()
      .get();

    await attemptRef.set({
      sessionId: input.sessionId,
      questionId: question.id,
      questionText: question.text,
      attemptNumber: previous.data().count + 1,
      durationSec: Math.round(result.durationSec * 10) / 10,
      wordsPerMinute: Math.round(words / (result.durationSec / 60)),
      transcript,
      detectedLanguage: result.language,
      status: "transcribed",
      evaluation: null,
      evalTries: 0,
      audioPath: path,
      createdAt: FieldValue.serverTimestamp(),
    });
    return toAttempt(await attemptRef.get());
  } catch (err) {
    // The user shouldn't lose a daily answer for a failure that wasn't theirs.
    await refundQuota(uid, "answers");
    await file?.delete({ ignoreNotFound: true }).catch(() => {});
    if (err instanceof ProviderError && err.kind === "bad_input") {
      throw new ApiError(422, "unsupported_audio", "We couldn't process this recording. Please record again.");
    }
    throw err;
  }
}

/* ------------------------------------------------------------------ */
/* Evaluate                                                            */
/* ------------------------------------------------------------------ */

const evalSchema = z.object({
  scores: z.object({
    grammar: z.number(),
    fluency: z.number(),
    clarity: z.number(),
    structure: z.number(),
    relevance: z.number(),
  }),
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
  mistakes: z.array(z.object({ original: z.string(), correction: z.string(), explanation: z.string() })),
  improved_answer: z.string(),
  recommendation: z.string(),
  focus_areas: z.array(z.string()),
});

const clamp10 = (n: number) => Math.max(0, Math.min(10, Math.round(n)));
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / (xs.length || 1);

/** Normalise model output; overall scores are computed here, never trusted from the model. */
function normalise(raw: z.infer<typeof evalSchema>): Evaluation {
  const scores: Scores = {
    grammar: clamp10(raw.scores.grammar),
    fluency: clamp10(raw.scores.fluency),
    clarity: clamp10(raw.scores.clarity),
    structure: clamp10(raw.scores.structure),
    relevance: clamp10(raw.scores.relevance),
  };
  const all = Object.values(scores);
  const focus = raw.focus_areas.filter((f): f is FocusAreaId => (FOCUS_AREA_IDS as string[]).includes(f));
  return {
    scores,
    overall: Math.round(avg(all) * 10),
    languageScore: Math.round(avg([scores.grammar, scores.fluency, scores.clarity]) * 10),
    answerScore: Math.round(avg([scores.structure, scores.relevance]) * 10),
    strengths: raw.strengths.slice(0, 3),
    improvements: raw.improvements.slice(0, 3),
    mistakes: raw.mistakes.slice(0, 4),
    improvedAnswer: raw.improved_answer.trim(),
    recommendation: raw.recommendation.trim(),
    focusAreas: [...new Set(focus)].slice(0, 2),
  };
}

export async function evaluateAttempt(uid: string, sessionId: string, attemptId: string): Promise<Attempt> {
  const attemptRef = refs.attempt(uid, sessionId, attemptId);
  const [attemptSnap, sessionSnap, userSnap] = await Promise.all([
    attemptRef.get(),
    refs.session(uid, sessionId).get(),
    refs.user(uid).get(),
  ]);
  if (!attemptSnap.exists || !sessionSnap.exists) throw errors.notFound("Answer");

  // Idempotent: evaluating twice never costs twice.
  if (attemptSnap.get("status") === "evaluated") return toAttempt(attemptSnap);
  if (((attemptSnap.get("evalTries") as number | undefined) ?? 0) >= MAX_EVAL_TRIES) {
    throw new ApiError(429, "eval_retry_limit", "We couldn't evaluate this answer. Please record it again.");
  }

  const provider = llm();
  if (!provider.isConfigured()) throw errors.notConfigured("AI evaluation");
  await attemptRef.update({ evalTries: FieldValue.increment(1) });

  let evaluation: Evaluation;
  try {
    const result = await provider.completeJson({
      operation: "evaluation",
      system: EVALUATION_SYSTEM,
      user: evaluationUserPrompt({
        roleLabel: labelFor(ROLES, sessionSnap.get("role")),
        experienceLabel: labelFor(EXPERIENCE_LEVELS, userSnap.get("experience")),
        question: attemptSnap.get("questionText"),
        transcript: attemptSnap.get("transcript"),
        durationSec: attemptSnap.get("durationSec"),
        wordsPerMinute: attemptSnap.get("wordsPerMinute"),
        language: attemptSnap.get("detectedLanguage"),
      }),
      schemaName: "answer_evaluation",
      schema: EVALUATION_SCHEMA as unknown as Record<string, unknown>,
      maxOutputTokens: serverEnv.openai.maxOutputTokensEvaluation,
      uid,
    });
    const parsed = evalSchema.safeParse(result.data);
    if (!parsed.success) throw new ProviderError(provider.name, "bad_output", "evaluation failed schema validation");
    evaluation = normalise(parsed.data);
  } catch (err) {
    await attemptRef.update({ status: "evaluation_failed" }).catch(() => {});
    throw err;
  }

  await recordEvaluation(uid, sessionId, attemptId, evaluation);
  return toAttempt(await attemptRef.get());
}

/** Writes the evaluation and updates session + progress aggregates atomically. */
async function recordEvaluation(uid: string, sessionId: string, attemptId: string, evaluation: Evaluation) {
  const db = refs.user(uid).firestore;
  const attemptRef = refs.attempt(uid, sessionId, attemptId);
  const sessionRef = refs.session(uid, sessionId);
  const statsRef = refs.stats(uid);

  await db.runTransaction(async (tx) => {
    const [attempt, session, stats] = await Promise.all([tx.get(attemptRef), tx.get(sessionRef), tx.get(statsRef)]);
    if (attempt.get("status") === "evaluated") return;

    const questionId = attempt.get("questionId") as string;
    const answered = (session.get("answeredQuestionIds") as string[] | undefined) ?? [];
    const best = { ...((session.get("bestScores") as Record<string, number> | undefined) ?? {}) };
    const firstForSession = answered.length === 0;
    const firstForQuestion = !answered.includes(questionId);
    best[questionId] = Math.max(best[questionId] ?? 0, evaluation.overall);
    const bestValues = Object.values(best);

    tx.update(attemptRef, { status: "evaluated", evaluation, evaluatedAt: FieldValue.serverTimestamp() });
    tx.update(sessionRef, {
      answeredQuestionIds: FieldValue.arrayUnion(questionId),
      bestScores: best,
      averageScore: Math.round(avg(bestValues)),
      lastActivityAt: FieldValue.serverTimestamp(),
    });

    const now = new Date();
    const trend = ((stats.get("trend") as unknown[] | undefined) ?? []).slice(-(TREND_KEEP - 1));
    trend.push({
      at: now.toISOString(),
      overall: evaluation.overall,
      languageScore: evaluation.languageScore,
      answerScore: evaluation.answerScore,
    });
    const days = new Set((stats.get("practiceDays") as string[] | undefined) ?? []);
    days.add(utcDay(now));

    const update: Record<string, unknown> = {
      attemptsCount: FieldValue.increment(1),
      evaluatedCount: FieldValue.increment(1),
      trend,
      practiceDays: [...days].sort().slice(-90),
      lastPracticeAt: FieldValue.serverTimestamp(),
    };
    for (const [k, v] of Object.entries(evaluation.scores)) update[`scoreSums.${k}`] = FieldValue.increment(v);
    for (const f of evaluation.focusAreas) update[`focusCounts.${f}`] = FieldValue.increment(1);
    if (firstForSession) update.sessionsCount = FieldValue.increment(1);
    if (firstForQuestion) update.questionsCompleted = FieldValue.increment(1);

    if (stats.exists) tx.update(statsRef, update);
    else {
      // update() can't create; set() with merge doesn't expand dotted paths, so build nested objects.
      tx.set(statsRef, {
        attemptsCount: 1,
        evaluatedCount: 1,
        trend,
        practiceDays: [...days],
        lastPracticeAt: FieldValue.serverTimestamp(),
        scoreSums: { ...evaluation.scores },
        focusCounts: Object.fromEntries(evaluation.focusAreas.map((f) => [f, 1])),
        sessionsCount: 1,
        questionsCompleted: 1,
      });
    }
  });
}

/* ------------------------------------------------------------------ */
/* Audio playback (owner only, streamed through the API)               */
/* ------------------------------------------------------------------ */

export async function readAnswerAudio(uid: string, sessionId: string, attemptId: string): Promise<Buffer> {
  const snap = await refs.attempt(uid, sessionId, attemptId).get();
  const path = snap.get("audioPath") as string | undefined;
  if (!snap.exists || !path || !hasBucket()) throw errors.notFound("Recording");
  const [buf] = await adminBucket().file(path).download();
  return buf;
}
