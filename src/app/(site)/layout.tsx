import { RevealObserver } from "@/components/motion/reveal-observer";
import { RefCapture } from "@/components/ref-capture";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

/** Public marketing website. No Firebase or auth is loaded here, so these pages stay light and fully static. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <RefCapture />
      <RevealObserver />
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
