import { scoreCard } from "@/server/og/card";
import { getPublicShare } from "@/server/services/share-public";

/** The score card as a PNG at a stable URL, for the native share sheet. */
export async function GET(_req: Request, ctx: RouteContext<"/share/[id]/card">) {
  const share = await getPublicShare((await ctx.params).id);
  if (!share) return new Response("Not found", { status: 404 });
  const img = scoreCard(share);
  img.headers.set("Cache-Control", "public, max-age=86400, immutable");
  return img;
}
