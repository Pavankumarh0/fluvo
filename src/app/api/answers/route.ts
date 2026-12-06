import { requireUser } from "@/server/auth";
import { ApiError, errors, handler } from "@/server/http";
import { MAX_UPLOAD_BYTES, submitAnswer } from "@/server/services/answers";
import { nextTurn, type NextTurn } from "@/server/services/conversation";
import { safeId } from "@/server/services/store";

export const maxDuration = 120;

/**
 * Upload a recorded answer (16 kHz mono WAV), store it privately and transcribe it.
 * With `converse=1` (live interview) the response also carries the interviewer's
 * next turn, generated from what the candidate said: one round trip per turn.
 */
export const POST = handler(async (req: Request) => {
  const user = await requireUser(req);

  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_UPLOAD_BYTES + 64 * 1024) throw new ApiError(413, "too_large", "This recording is too large.");

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    throw errors.badRequest("Expected a multipart form upload.");
  }
  const sessionId = safeId(form.get("sessionId"));
  const questionId = safeId(form.get("questionId"));
  const audio = form.get("audio");
  if (!sessionId || !questionId) throw errors.badRequest("sessionId and questionId are required.");
  if (!(audio instanceof Blob) || audio.size === 0) {
    throw new ApiError(422, "empty_recording", "The recording is empty. Please try again.");
  }
  if (audio.size > MAX_UPLOAD_BYTES) throw new ApiError(413, "too_large", "This recording is too large.");

  const wav = Buffer.from(await audio.arrayBuffer());
  const t0 = Date.now();
  const attempt = await submitAnswer(user.uid, { sessionId, questionId, wav });
  console.info(`[answers] transcribed ${attempt.durationSec}s of audio in ${Date.now() - t0}ms`);
  let next: NextTurn | null = null;
  if (form.get("converse") === "1") {
    next = await nextTurn(user.uid, sessionId, attempt).catch((err) => {
      console.warn("[answers] next turn failed:", err instanceof Error ? err.message : err);
      return null;
    });
  }
  return Response.json({ attempt, next }, { status: 201 });
});
