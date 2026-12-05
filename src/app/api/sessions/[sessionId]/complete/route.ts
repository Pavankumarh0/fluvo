import { requireUser } from "@/server/auth";
import { errors, handler } from "@/server/http";
import { completeSession } from "@/server/services/sessions";
import { safeId } from "@/server/services/store";

export const POST = handler(async (req: Request, ctx: RouteContext<"/api/sessions/[sessionId]/complete">) => {
  const user = await requireUser(req);
  const sid = safeId((await ctx.params).sessionId);
  if (!sid) throw errors.notFound("Practice session");
  return Response.json({ session: await completeSession(user.uid, sid) });
});
