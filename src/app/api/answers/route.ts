import { requireUser } from "@/server/auth";
import { ApiError, errors, handler } from "@/server/http";
import { MAX_UPLOAD_BYTES, submitAnswer } from "@/server/services/answers";
import { safeId } from "@/server/services/store";

export const maxDuration = 120;

/** Upload a recorded answer (16 kHz mono WAV), store it privately and transcribe it. */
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
  const attempt = await submitAnswer(user.uid, { sessionId, questionId, wav });
  return Response.json({ attempt }, { status: 201 });
});
