import { z } from "zod";
import { requireUser } from "@/server/auth";
import { handler, readJson } from "@/server/http";
import { claimReferral } from "@/server/services/referrals";

const schema = z.object({ code: z.string().trim().min(1).max(20) }).strict();

export const POST = handler(async (req: Request) => {
  const user = await requireUser(req);
  const { code } = schema.parse(await readJson(req));
  return Response.json({ result: await claimReferral(user.uid, code) });
});
