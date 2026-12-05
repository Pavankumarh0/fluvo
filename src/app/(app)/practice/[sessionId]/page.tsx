import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingScreen } from "@/components/ui/states";
import { PracticeRoom } from "./practice-room";

export const metadata: Metadata = { title: "Practice" };

// Auth-gated: RequireAuth renders a loader until the client knows the user, so this
// segment is intentionally not in the prerendered shell (see docs/messages/instant-unrendered-segment).
export const instant = false;

export default function Page() {
  return (
    <Suspense fallback={<LoadingScreen label="Opening your interview" />}>
      <PracticeRoom />
    </Suspense>
  );
}
