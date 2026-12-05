import { requireUser } from "@/server/auth";
import { handler } from "@/server/http";
import { getUsage } from "@/server/rate-limit";

export const GET = handler(async (req: Request) => {
  const user = await requireUser(req);
  return Response.json({ usage: await getUsage(user.uid) });
});
