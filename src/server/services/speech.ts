import "server-only";
import { createHash } from "node:crypto";
import { lineText, type LineId } from "@/config/interviewer";
import type { RoleId } from "@/config/options";
import type { Evaluation, Question } from "@/lib/types";
import { adminBucket, adminDb, hasBucket } from "../firebase-admin";
import { errors } from "../http";
import { tts } from "../providers";
import { consumeQuota, refundQuota } from "../rate-limit";
import { recordUsage } from "../usage";
import { refs } from "./store";

export type SpeechKind = "question" | "feedback" | "example" | "line";

export interface SpeechInput {
  kind: SpeechKind;
  sessionId: string;
  questionId?: string;
  attemptId?: string;
  lineId?: LineId;
}

/**
 * Builds the text to speak on the server from stored data. The browser can
 * only say *what* to read (a question or an evaluation), never send arbitrary
 * text — this keeps TTS spend bounded and cacheable.
 */
async function resolveText(uid: string, input: SpeechInput): Promise<string> {
  if (input.kind === "line") {
    // Fixed interviewer lines; only the intro varies (by the session's role).
    if (!input.lineId) throw errors.badRequest("lineId is required.");
    const snap = await refs.session(uid, input.sessionId).get();
    if (!snap.exists) throw errors.notFound("Practice session");
    return lineText(input.lineId, snap.get("role") as RoleId | undefined);
  }
  if (input.kind === "question") {
    const snap = await refs.session(uid, input.sessionId).get();
    const q = ((snap.get("questions") as Question[] | undefined) ?? []).find((x) => x.id === input.questionId);
    if (!snap.exists || !q) throw errors.notFound("Question");
    return q.text;
  }
  if (!input.attemptId) throw errors.badRequest("attemptId is required.");
  const snap = await refs.attempt(uid, input.sessionId, input.attemptId).get();
  const ev = snap.get("evaluation") as Evaluation | null | undefined;
  if (!snap.exists || !ev) throw errors.notFound("Feedback");
  if (input.kind === "example") return ev.improvedAnswer;
  return [
    `Your overall score is ${ev.overall} out of 100.`,
    ev.strengths[0] ? `What went well: ${ev.strengths[0]}` : "",
    ev.improvements[0] ? `To improve: ${ev.improvements[0]}` : "",
    `Next time: ${ev.recommendation}`,
  ]
    .filter(Boolean)
    .join(" ");
}

export async function speak(
  uid: string,
  input: SpeechInput,
): Promise<{ audio: Buffer; mimeType: string; cached: boolean }> {
  const provider = tts();
  if (!provider.isConfigured()) throw errors.notConfigured("Text-to-speech");

  const text = await resolveText(uid, input);
  // Cache key covers voice settings and the exact text. Question audio is shared across users.
  const key = createHash("sha256").update(`${provider.voiceKey}\n${text}`).digest("hex");
  const cache = audioCache(key);

  const hit = await cache.read();
  if (hit) {
    recordUsage({
      uid,
      provider: provider.name,
      operation: "tts",
      model: provider.model,
      units: { characters: 0 },
      costUsd: 0,
      ok: true,
      latencyMs: 0,
      cached: true,
    });
    return { audio: hit, mimeType: "audio/mpeg", cached: true };
  }

  await consumeQuota(uid, "tts");
  try {
    const result = await provider.synthesize(text, { uid });
    await cache
      .write(result.audio)
      .catch((err) => console.warn("[tts] cache write failed:", err instanceof Error ? err.message : err));
    return { audio: result.audio, mimeType: result.mimeType, cached: false };
  } catch (err) {
    await refundQuota(uid, "tts");
    throw err;
  }
}

/**
 * Synthesise server-built text, reading/writing the shared cache when `cache`
 * is set. Quota is the caller's job (used by the live interview, which counts
 * one unit per reply however many parts it has).
 */
export async function synthText(uid: string, text: string, { cache: useCache }: { cache: boolean }): Promise<Buffer> {
  const provider = tts();
  const key = createHash("sha256").update(`${provider.voiceKey}\n${text}`).digest("hex");
  const cache = useCache ? audioCache(key) : null;
  const hit = await cache?.read().catch(() => null);
  if (hit) return hit;
  const result = await provider.synthesize(text, { uid });
  if (cache) void cache.write(result.audio).catch(() => {});
  return result.audio;
}

/** TTS audio cache: Cloud Storage when configured, otherwise Firestore (docs are capped near 1 MB). */
const FIRESTORE_MAX_BYTES = 900_000;

function audioCache(key: string) {
  if (hasBucket()) {
    const file = adminBucket().file(`tts-cache/${key}.mp3`);
    return {
      async read(): Promise<Buffer | null> {
        const [exists] = await file.exists();
        return exists ? (await file.download())[0] : null;
      },
      async write(audio: Buffer) {
        await file.save(audio, { contentType: "audio/mpeg", resumable: false });
      },
    };
  }
  const doc = adminDb().doc(`ttsCache/${key}`);
  return {
    async read(): Promise<Buffer | null> {
      const snap = await doc.get();
      const data = snap.get("audio") as Buffer | Uint8Array | undefined;
      return data ? Buffer.from(data) : null;
    },
    async write(audio: Buffer) {
      if (audio.length > FIRESTORE_MAX_BYTES) return; // too large to cache in a document
      await doc.set({ audio, bytes: audio.length, createdAt: new Date() });
    },
  };
}
