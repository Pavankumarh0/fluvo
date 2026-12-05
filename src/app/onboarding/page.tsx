import type { Metadata } from "next";
import { RequireAuth } from "@/components/guards";
import { Onboarding } from "./onboarding";

export const metadata: Metadata = { title: "Get started" };

export default function Page() {
  return (
    <RequireAuth requireOnboarded={false}>
      <Onboarding />
    </RequireAuth>
  );
}
