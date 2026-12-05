import { requireUser } from "@/server/auth";
import { handler } from "@/server/http";
import { getProgress } from "@/server/services/progress";

export const GET = handler(async (req: Request) => {
  const user = await requireUser(req);
  return Response.json({ progress: await getProgress(user.uid) });
});
