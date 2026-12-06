import type { MetadataRoute } from "next";
import { SITE } from "@/config/site";

const PRIVATE = ["/api/", "/home", "/practice", "/history", "/progress", "/profile", "/onboarding", "/signin", "/welcome"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: PRIVATE },
    sitemap: `${SITE.url}/sitemap.xml`,
  };
}
