import { ROLE_PAGES, rolePageBySlug } from "@/config/site";
import { OG_SIZE, ogCard } from "@/server/og/card";

export const alt = "Interview questions and AI practice";
export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return ROLE_PAGES.map((r) => ({ role: r.slug }));
}

export default async function Image({ params }: { params: Promise<{ role: string }> }) {
  const page = rolePageBySlug((await params).role) ?? ROLE_PAGES[0];
  return ogCard({
    eyebrow: "Interview questions",
    title: page.h1,
    subtitle: page.metaDescription,
  });
}
