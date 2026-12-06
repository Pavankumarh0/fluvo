import type { Metadata, Viewport } from "next";
import { Manrope, Sora } from "next/font/google";
import { BRAND } from "@/config/brand";
import { SITE } from "@/config/site";
import "./globals.css";

const sora = Sora({ variable: "--font-sora", subsets: ["latin"], weight: ["600", "700", "800"] });
const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: SITE.title, template: `%s | ${BRAND.name}` },
  description: SITE.description,
  applicationName: BRAND.name,
  keywords: [
    "AI mock interview",
    "interview practice",
    "interview questions for freshers",
    "spoken English practice",
    "BPO interview preparation",
    "HR interview questions",
  ],
  openGraph: { siteName: SITE.name, locale: SITE.locale, type: "website", title: SITE.title, description: SITE.description, url: "/" },
  twitter: { card: "summary_large_image", title: SITE.title, description: SITE.description },
  appleWebApp: { capable: true, title: BRAND.name, statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: BRAND.colors.navy,
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${sora.variable} ${manrope.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        {/* Marks JS as available before first paint, so scroll-reveal content is only hidden when it can be revealed. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body className="min-h-full">
        {children}
      </body>
    </html>
  );
}
