import { requireUser } from "@/server/auth";
import { handler } from "@/server/http";
import { referralSummary } from "@/server/services/referrals";

export const GET = handler(async (req: Request) => {
  const user = await requireUser(req);
  return Response.json({ referral: await referralSummary(user.uid) });
});
