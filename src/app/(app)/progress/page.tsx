import type { Metadata } from "next";
import { ProgressDashboard } from "./progress-dashboard";

export const metadata: Metadata = { title: "Progress" };

// Auth-gated: RequireAuth renders a loader until the client knows the user, so this
// segment is intentionally not in the prerendered shell (see docs/messages/instant-unrendered-segment).
export const instant = false;

export default function Page() {
  return <ProgressDashboard />;
}
