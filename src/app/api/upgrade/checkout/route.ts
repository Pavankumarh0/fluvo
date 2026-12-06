import { requireUser } from "@/server/auth";
import { handler } from "@/server/http";
import { checkBurstLimit } from "@/server/rate-limit";
import { checkoutStatus, createSprintCheckout } from "@/server/services/billing";

/** Starts a Dodo checkout for Interview Sprint. The price is set in Dodo, not by the browser. */
export const POST = handler(async (req: Request) => {
  const user = await requireUser(req);
  checkBurstLimit(user.uid);
  return Response.json(await createSprintCheckout(user.uid));
});

/** Status of the signed-in user's own checkout (after returning from Dodo). */
export const GET = handler(async (req: Request) => {
  const user = await requireUser(req);
  const id = new URL(req.url).searchParams.get("id") ?? "";
  return Response.json({ status: await checkoutStatus(user.uid, id) });
});
