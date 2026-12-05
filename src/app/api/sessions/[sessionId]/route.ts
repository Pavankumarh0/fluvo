import { requireUser } from "@/server/auth";
import { errors, handler } from "@/server/http";
import { getSession } from "@/server/services/sessions";
import { safeId } from "@/server/services/store";

export const GET = handler(async (req: Request, ctx: RouteContext<"/api/sessions/[sessionId]">) => {
  const user = await requireUser(req);
  const sid = safeId((await ctx.params).sessionId);
  if (!sid) throw errors.notFound("Practice session");
  return Response.json({ session: await getSession(user.uid, sid) });
});
