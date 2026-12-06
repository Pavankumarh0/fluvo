import { requireUser } from "@/server/auth";
import { errors, handler } from "@/server/http";
import { createShare } from "@/server/services/shares";
import { safeId } from "@/server/services/store";

export const POST = handler(async (req: Request, ctx: RouteContext<"/api/sessions/[sessionId]/share">) => {
  const user = await requireUser(req);
  const sid = safeId((await ctx.params).sessionId);
  if (!sid) throw errors.notFound("Practice session");
  return Response.json({ shareId: await createShare(user.uid, sid) });
});
