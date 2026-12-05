import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingScreen } from "@/components/ui/states";
import { SessionReview } from "./session-review";

export const metadata: Metadata = { title: "Session review" };

// Auth-gated: RequireAuth renders a loader until the client knows the user, so this
// segment is intentionally not in the prerendered shell (see docs/messages/instant-unrendered-segment).
export const instant = false;

export default function Page() {
  return (
    <Suspense fallback={<LoadingScreen label="Loading session" />}>
      <SessionReview />
    </Suspense>
  );
}
