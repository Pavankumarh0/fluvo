import { z } from "zod";
import { requireUser } from "@/server/auth";
import { handler, readJson } from "@/server/http";
import { checkBurstLimit } from "@/server/rate-limit";
import { recordUpgradeInterest } from "@/server/services/billing";

const schema = z.object({ plan: z.literal("sprint") }).strict();

/** "Notify me" for paid plans while payments are not live. */
export const POST = handler(async (req: Request) => {
  const user = await requireUser(req);
  checkBurstLimit(user.uid);
  const { plan } = schema.parse(await readJson(req));
  await recordUpgradeInterest(user.uid, plan);
  return Response.json({ ok: true });
});
