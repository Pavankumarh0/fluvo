import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingScreen } from "@/components/ui/states";
import { PracticeRoom } from "./practice-room";

export const metadata: Metadata = { title: "Practice" };

export default function Page() {
  return (
    <Suspense fallback={<LoadingScreen label="Opening your interview" />}>
      <PracticeRoom />
    </Suspense>
  );
}
