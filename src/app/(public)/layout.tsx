import { RefCapture } from "@/components/ref-capture";
import { ProductProviders, productMetadata } from "@/components/product-providers";

export const metadata = productMetadata;

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <ProductProviders>
      <RefCapture />
      {children}
    </ProductProviders>
  );
}
