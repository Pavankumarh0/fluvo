import { requireUser } from "@/server/auth";
import { errors, handler } from "@/server/http";
import { readAnswerAudio } from "@/server/services/answers";
import { safeId } from "@/server/services/store";

/** Streams the user's own recording. Audio is never publicly addressable. */
export const GET = handler(async (req: Request, ctx: RouteContext<"/api/answers/[attemptId]/audio">) => {
  const user = await requireUser(req);
  const aid = safeId((await ctx.params).attemptId);
  const sid = safeId(new URL(req.url).searchParams.get("sessionId"));
  if (!aid || !sid) throw errors.notFound("Recording");
  const audio = await readAnswerAudio(user.uid, sid, aid);
  return new Response(new Uint8Array(audio), {
    headers: { "Content-Type": "audio/wav", "Cache-Control": "private, no-store" },
  });
});
