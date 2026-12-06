import type { Metadata } from "next";
import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";
import { CallMock } from "@/components/site/call-mock";
import { BeforeAfter, CollegesStrip, Comparison } from "@/components/site/landing-extras";
import { PricingCards } from "@/components/site/pricing-cards";
import { Faq } from "@/components/site/faq";
import { JsonLd, faqJsonLd } from "@/components/site/json-ld";
import { buttonClass } from "@/components/ui/button";
import { BRAND } from "@/config/brand";
import { INTERVIEWER } from "@/config/interviewer";
import { HOME_FAQS, ROLE_PAGES, SITE } from "@/config/site";

export const metadata: Metadata = {
  title: { absolute: SITE.title },
  description: SITE.description,
  alternates: { canonical: "/" },
};

const STEPS = [
  {
    n: "01",
    title: "Pick your target role",
    body: "Customer support, sales, BPO, entry-level IT or any fresher role. Choose HR, role-specific or mixed questions.",
  },
  {
    n: "02",
    title: `Take the call with ${INTERVIEWER.name}`,
    body: "Tap once and talk, just like a phone screening round. She asks, listens, reacts and moves on. No buttons between answers.",
  },
  {
    n: "03",
    title: "Get feedback and try again",
    body: "See your transcript, scores and exact corrections, then hear a stronger version of your own answer and retry.",
  },
];

const FEATURES = [
  {
    title: "Exact grammar fixes",
    body: "Not “work on your grammar”. You see what you said, what to say instead, and why.",
    icon: "M4 7h10M4 12h16M4 17h7M17 15l2 2 4-4",
  },
  {
    title: "Fluency & filler words",
    body: "Speaking pace and every “umm”, “basically” and “like” flagged in your transcript.",
    icon: "M3 12h2l2-6 4 12 3-9 2 3h5",
  },
  {
    title: "Answer structure",
    body: "Coaching on a clear beginning, middle and end, using STAR for experience questions.",
    icon: "M4 5h16v4H4zM4 11h10v4H4zM4 17h6v2H4z",
  },
  {
    title: "A better version of your answer",
    body: "Your own answer, rewritten stronger, in your words. Listen to it, then practise it.",
    icon: "M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z",
  },
  {
    title: "Progress you can see",
    body: "Scores across sessions and the areas to focus on next, so every practice counts.",
    icon: "M4 19V9M10 19V5M16 19v-7M22 19H2",
  },
  {
    title: "Private by design",
    body: "Voice only, no camera. Your practice history is visible only to you.",
    icon: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  },
];

const PROBLEMS = [
  "You know the answer, but it comes out jumbled.",
  "Your mind goes blank when the interviewer is waiting.",
  "Practising in your head never feels like the real thing.",
  "Friends say “it was fine” but can't tell you what to fix.",
];

export default function LandingPage() {
  const appLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: BRAND.name,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Web, Android, iOS",
    description: SITE.description,
    url: SITE.url,
    offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
  };
  const orgLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: BRAND.name,
    url: SITE.url,
    logo: `${SITE.url}/icons/icon-512.png`,
    ...(SITE.supportEmail ? { email: SITE.supportEmail } : {}),
  };
  const siteLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: BRAND.name,
    url: SITE.url,
    inLanguage: "en-IN",
  };

  return (
    <>
      <JsonLd data={[orgLd, siteLd, appLd, faqJsonLd(HOME_FAQS)]} />

      {/* Hero */}
      <section className="bg-grid relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-16 px-5 pb-36 pt-14 lg:grid-cols-[1.1fr_1fr] lg:pb-32 lg:pt-20">
          <div className="animate-fade-up">
            <p className="inline-flex items-center gap-2 rounded-full bg-navy-800 px-3 py-1.5 text-xs font-semibold text-lime-400 ring-1 ring-navy-600">
              <span className="size-1.5 rounded-full bg-lime-400" /> AI mock interviews for freshers
            </p>
            <h1 className="text-balance mt-6 font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Practise your interview out loud.{" "}
              <span className="relative inline-block -rotate-1 rounded-xl bg-lime-400 px-3 text-navy-900">Get hired.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-mist-300">
              {INTERVIEWER.name}, your AI interviewer, calls you with real interview questions. You answer like the real
              thing, then get instant feedback on grammar, fluency and clarity, plus a stronger version of your own answer.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link href="/signin" className={buttonClass("primary", "lg")}>
                Start practising free
              </Link>
              <Link href="#how-it-works" className={buttonClass("secondary", "lg")}>
                See how it works
              </Link>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-mist-400">
              {["Free to start", "No card needed", "Voice only, no camera", "Works on your phone"].map((t) => (
                <li key={t} className="inline-flex items-center gap-2">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-lime-400)" strokeWidth="3" aria-hidden>
                    <path d="M5 12l5 5 9-10" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <CallMock />
        </div>
      </section>

      {/* Problem */}
      <section className="border-y border-navy-800 bg-navy-950">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 lg:grid-cols-2">
          <div>
            <h2 className="text-balance font-display text-3xl font-bold text-white sm:text-4xl">
              Interviews don&apos;t test what you know. They test how you say it.
            </h2>
            <p className="mt-5 max-w-lg leading-relaxed text-mist-300">
              Most freshers lose interviews in the first two minutes, not because they lack skills, but because nerves,
              grammar slips and rambling answers hide them. The fix is practice that feels real, with feedback that is
              specific.
            </p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {PROBLEMS.map((p) => (
              <li key={p} className="rounded-2xl bg-navy-850 p-5 text-mist-100 ring-1 ring-navy-700">
                <span className="mb-3 block font-display text-2xl text-coral" aria-hidden>
                  “
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <BeforeAfter />

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-20">
        <div className="mx-auto max-w-6xl px-5 py-24">
          <p className="text-sm font-semibold uppercase tracking-widest text-lime-400">How it works</p>
          <h2 className="text-balance mt-3 max-w-2xl font-display text-3xl font-bold text-white sm:text-4xl">
            A real interview rehearsal in under ten minutes
          </h2>
          <ol className="mt-12 grid gap-5 md:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.n} className="rounded-[var(--radius-card)] bg-navy-850 p-7 ring-1 ring-navy-700">
                <span className="font-display text-sm font-bold text-lime-400">{s.n}</span>
                <h3 className="mt-4 font-display text-xl font-bold text-white">{s.title}</h3>
                <p className="mt-3 leading-relaxed text-mist-300">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-20 bg-mist-50 text-navy-900">
        <div className="mx-auto max-w-6xl px-5 py-24">
          <p className="text-sm font-semibold uppercase tracking-widest text-navy-500">Feedback that actually helps</p>
          <h2 className="text-balance mt-3 max-w-2xl font-display text-3xl font-bold sm:text-4xl">
            Know exactly what to fix after every answer
          </h2>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="rounded-[var(--radius-card)] bg-white p-7 shadow-[0_10px_30px_-18px_rgb(8_13_43/0.4)]">
                <span className="grid size-11 place-items-center rounded-xl bg-navy-900 text-lime-400">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d={f.icon} />
                  </svg>
                </span>
                <h3 className="mt-5 font-display text-lg font-bold">{f.title}</h3>
                <p className="mt-2 leading-relaxed text-navy-600">{f.body}</p>
              </div>
            ))}
          </div>
          <p className="mt-8 text-sm text-navy-500">
            Your accent, voice and personality are never scored, only the language and the answer.
          </p>
        </div>
      </section>

      {/* Roles */}
      <section id="roles" className="scroll-mt-20">
        <div className="mx-auto max-w-6xl px-5 py-24">
          <p className="text-sm font-semibold uppercase tracking-widest text-lime-400">Built for your first job</p>
          <h2 className="text-balance mt-3 max-w-2xl font-display text-3xl font-bold text-white sm:text-4xl">
            Questions for the role you&apos;re applying to
          </h2>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ROLE_PAGES.map((r) => (
              <Link
                key={r.slug}
                href={`/interview-practice/${r.slug}`}
                className="group flex flex-col justify-between rounded-[var(--radius-card)] bg-navy-850 p-7 ring-1 ring-navy-700 transition hover:-translate-y-0.5 hover:ring-lime-400/60"
              >
                <div>
                  <h3 className="font-display text-xl font-bold text-white">{r.name}</h3>
                  <p className="mt-2 line-clamp-3 leading-relaxed text-mist-400">{r.intro}</p>
                </div>
                <span className="mt-6 text-sm font-semibold text-lime-400">
                  Sample questions <span className="inline-block transition-transform group-hover:translate-x-1">→</span>
                </span>
              </Link>
            ))}
            <Link
              href="/signin"
              className="flex flex-col justify-between rounded-[var(--radius-card)] bg-lime-400 p-7 text-navy-900 transition hover:-translate-y-0.5"
            >
              <div>
                <h3 className="font-display text-xl font-bold">Not sure where to start?</h3>
                <p className="mt-2 leading-relaxed text-navy-700">
                  Start with the HR questions every interview asks, like “Tell me about yourself”.
                </p>
              </div>
              <span className="mt-6 text-sm font-bold">Start free →</span>
            </Link>
          </div>
        </div>
      </section>

      <Comparison />

      {/* Pricing */}
      <section id="pricing" className="scroll-mt-20">
        <div className="mx-auto max-w-6xl px-5 py-24">
          <p className="text-sm font-semibold uppercase tracking-widest text-lime-400">Pricing</p>
          <h2 className="text-balance mt-3 max-w-2xl font-display text-3xl font-bold text-white sm:text-4xl">
            Free to start. No card needed.
          </h2>
          <div className="mt-12">
            <PricingCards compact />
          </div>
          <p className="mt-6 text-sm text-mist-500">
            Paid plans aren&apos;t on sale yet. <Link href="/pricing" className="text-lime-400 underline">See full pricing</Link>
          </p>
        </div>
      </section>

      <CollegesStrip />

      {/* Trust */}
      <section className="border-y border-navy-800 bg-navy-950">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-16 md:grid-cols-3">
          {[
            ["Made for Indian English", "Speech recognition tuned for Indian voices, so you can speak naturally."],
            ["Honest, kind feedback", "What went well first, then the few things that will make the biggest difference."],
            ["Practice anywhere", "Runs in your phone's browser. Add it to your home screen like an app."],
          ].map(([t, b]) => (
            <div key={t}>
              <h3 className="font-display text-lg font-bold text-white">{t}</h3>
              <p className="mt-2 leading-relaxed text-mist-400">{b}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20">
        <div className="mx-auto max-w-4xl px-5 py-24">
          <h2 className="text-center font-display text-3xl font-bold text-white sm:text-4xl">Frequently asked questions</h2>
          <div className="mt-10">
            <Faq items={HOME_FAQS} />
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="px-5 pb-24">
        <div className="bg-grid relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-lime-400 px-8 py-16 text-center text-navy-900 sm:py-20">
          <LogoMark size={44} color="var(--color-navy-900)" className="mx-auto" />
          <h2 className="text-balance mx-auto mt-6 max-w-2xl font-display text-3xl font-extrabold sm:text-5xl">
            Your next interview could be your first offer.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-navy-700">
            Do one practice call today. It takes less time than reading another list of interview tips.
          </p>
          <Link href="/signin" className={buttonClass("secondary", "lg", "mt-8")}>
            Start practising free
          </Link>
        </div>
      </section>
    </>
  );
}
