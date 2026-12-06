import type { Metadata } from "next";
import { AuthProvider } from "@/components/auth-provider";

/**
 * Product areas (app, sign-in, onboarding) are private: keep them out of
 * search results. Marketing pages are indexed instead.
 */
export const productMetadata: Metadata = { robots: { index: false, follow: false } };

export function ProductProviders({ children }: { children: React.ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}
