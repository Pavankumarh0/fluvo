import { BRAND } from "@/config/brand";
import { OG_SIZE, ogCard } from "@/server/og/card";

export const alt = `${BRAND.name}: AI mock interview practice for freshers`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogCard({
    eyebrow: "AI mock interviews",
    title: "Practise your interview out loud.",
    subtitle: "A phone-style call with an AI interviewer, then instant feedback on grammar, fluency and clarity.",
  });
}
