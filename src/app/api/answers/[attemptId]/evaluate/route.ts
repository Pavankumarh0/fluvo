import { z } from "zod";
import { requireUser } from "@/server/auth";
import { errors, handler, readJson } from "@/server/http";
import { evaluateAttempt } from "@/server/services/answers";
import { safeId } from "@/server/services/store";

export const maxDuration = 60;

const bodySchema = z.object({ sessionId: z.string() });

export const POST = handler(async (req: Request, ctx: RouteContext<"/api/answers/[attemptId]/evaluate">) => {
  const user = await requireUser(req);
  const aid = safeId((await ctx.params).attemptId);
  const sid = safeId(bodySchema.parse(await readJson(req)).sessionId);
  if (!aid || !sid) throw errors.notFound("Answer");
  return Response.json({ attempt: await evaluateAttempt(user.uid, sid, aid) });
});
