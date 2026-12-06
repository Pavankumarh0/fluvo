import { BRAND } from "@/config/brand";
import { OG_SIZE, ogCard, scoreCard } from "@/server/og/card";
import { getPublicShare } from "@/server/services/share-public";

export const alt = `Interview practice score card on ${BRAND.name}`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const share = await getPublicShare((await params).id);
  if (!share) {
    return ogCard({
      eyebrow: "AI mock interviews",
      title: "Practise your interview out loud.",
      subtitle: "A phone-style call with an AI interviewer, then instant feedback.",
    });
  }
  return scoreCard(share);
}
