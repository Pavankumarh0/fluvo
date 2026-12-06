import type { Metadata } from "next";
import { Faq } from "@/components/site/faq";
import { JsonLd, breadcrumbJsonLd, faqJsonLd } from "@/components/site/json-ld";
import { PricingCards } from "@/components/site/pricing-cards";
import { BRAND } from "@/config/brand";
import { PRICING_FAQS } from "@/config/pricing";
import { OG_BASE, SITE } from "@/config/site";

const TITLE = "Pricing: Free AI Interview Practice";
const DESCRIPTION = `${BRAND.name} is free to start: practice calls with an AI interviewer and instant feedback, no card needed. Interview Sprint and Pro plans are coming soon.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/pricing" },
  openGraph: { ...OG_BASE, title: TITLE, description: DESCRIPTION, url: "/pricing" },
};

export default function PricingPage() {
  return (
    <>
      <JsonLd
        data={[
          faqJsonLd(PRICING_FAQS),
          breadcrumbJsonLd([
            { name: "Home", url: SITE.url },
            { name: "Pricing", url: `${SITE.url}/pricing` },
          ]),
        ]}
      />
      <section className="bg-grid border-b border-navy-800">
        <div className="mx-auto max-w-6xl px-5 pb-14 pt-14 text-center">
          <h1 className="text-balance mx-auto max-w-3xl font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Start free. Upgrade only when your interview is close.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-mist-300">
            Every feature you see in the app today is free. Paid plans for intensive preparation are on the way.
          </p>
        </div>
      </section>
      <div className="mx-auto max-w-6xl space-y-24 px-5 py-16">
        <PricingCards />
        <p className="-mt-16 text-center text-sm text-mist-500">
          Prices in Indian rupees. Paid plans aren&apos;t on sale yet, so you can&apos;t be charged.
        </p>
        <section aria-labelledby="pricing-faq" className="mx-auto max-w-4xl">
          <h2 id="pricing-faq" className="text-center font-display text-3xl font-bold text-white">
            Pricing questions
          </h2>
          <div className="mt-10">
            <Faq items={PRICING_FAQS} />
          </div>
        </section>
      </div>
    </>
  );
}
