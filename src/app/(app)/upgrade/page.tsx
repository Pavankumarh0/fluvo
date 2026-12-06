import type { Metadata } from "next";
import { UpgradeView } from "./upgrade-view";

export const metadata: Metadata = { title: "Upgrade" };

// Auth-gated like the other app pages: rendered on the client once the user is known.
export const instant = false;

export default function Page() {
  return <UpgradeView />;
}
