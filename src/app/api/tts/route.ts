import { z } from "zod";
import { LINE_IDS } from "@/config/interviewer";
import { requireUser } from "@/server/auth";
import { errors, handler, readJson } from "@/server/http";
import { speak } from "@/server/services/speech";
import { safeId } from "@/server/services/store";

export const maxDuration = 60;

const bodySchema = z.object({
  kind: z.enum(["question", "feedback", "example", "line"]),
  sessionId: z.string(),
  questionId: z.string().optional(),
  attemptId: z.string().optional(),
  /** Interviewer line id (kind "line"): a fixed allowlist, never free text. */
  lineId: z.enum(LINE_IDS).optional(),
});

/** Read a question, feedback, example answer or interviewer line aloud. Generated only on request; cached. */
export const POST = handler(async (req: Request) => {
  const user = await requireUser(req);
  const body = bodySchema.parse(await readJson(req));
  const sessionId = safeId(body.sessionId);
  if (!sessionId) throw errors.notFound("Practice session");
  const questionId = body.questionId ? safeId(body.questionId) ?? undefined : undefined;
  const attemptId = body.attemptId ? safeId(body.attemptId) ?? undefined : undefined;

  const result = await speak(user.uid, { kind: body.kind, sessionId, questionId, attemptId, lineId: body.lineId });
  return new Response(new Uint8Array(result.audio), {
    headers: {
      "Content-Type": result.mimeType,
      "Cache-Control": "private, max-age=86400",
      "X-Audio-Cache": result.cached ? "hit" : "miss",
    },
  });
});
