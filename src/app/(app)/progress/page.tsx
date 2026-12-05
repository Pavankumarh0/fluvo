import type { Metadata } from "next";
import { ProgressDashboard } from "./progress-dashboard";

export const metadata: Metadata = { title: "Progress" };

export default function Page() {
  return <ProgressDashboard />;
}
