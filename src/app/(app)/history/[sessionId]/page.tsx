import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingScreen } from "@/components/ui/states";
import { SessionReview } from "./session-review";

export const metadata: Metadata = { title: "Session review" };

export default function Page() {
  return (
    <Suspense fallback={<LoadingScreen label="Loading session" />}>
      <SessionReview />
    </Suspense>
  );
}
