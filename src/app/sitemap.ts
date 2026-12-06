import type { MetadataRoute } from "next";
import { ROLE_PAGES, SITE } from "@/config/site";

/** Public, indexable pages only. App screens are noindex and disallowed in robots.ts. */
export default function sitemap(): MetadataRoute.Sitemap {
  const u = (path: string) => `${SITE.url}${path}`;
  return [
    { url: u("/"), changeFrequency: "weekly", priority: 1 },
    { url: u("/interview-practice"), changeFrequency: "monthly", priority: 0.9 },
    ...ROLE_PAGES.map((r) => ({
      url: u(`/interview-practice/${r.slug}`),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    { url: u("/pricing"), changeFrequency: "monthly", priority: 0.7 },
    { url: u("/for-colleges"), changeFrequency: "monthly", priority: 0.6 },
    { url: u("/privacy"), changeFrequency: "yearly", priority: 0.2 },
    { url: u("/terms"), changeFrequency: "yearly", priority: 0.2 },
  ];
}
