import { Suspense } from "react";
import { LoadingScreen } from "@/components/ui/states";
import { AppShell } from "./app-shell";

export default function AppLayout({ children }: LayoutProps<"/">) {
  // The shell reads the URL (active tab, focused practice mode) — it streams in after the static shell.
  return (
    <Suspense fallback={<LoadingScreen label="Getting things ready" />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
