import { Suspense } from "react";
import { ProductProviders, productMetadata } from "@/components/product-providers";
import { LoadingScreen } from "@/components/ui/states";
import { AppShell } from "./app-shell";

export const metadata = productMetadata;

export default function AppLayout({ children }: LayoutProps<"/">) {
  // The shell reads the URL (active tab, focused practice mode) — it streams in after the static shell.
  return (
    <ProductProviders>
      <Suspense fallback={<LoadingScreen label="Getting things ready" />}>
        <AppShell>{children}</AppShell>
      </Suspense>
    </ProductProviders>
  );
}
