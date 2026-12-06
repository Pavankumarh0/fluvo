import type { Metadata } from "next";
import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";
import { CountUp } from "@/components/motion/count-up";
import { Marquee } from "@/components/motion/marquee";
import { FeatureBento } from "@/components/site/feature-bento";
import { LiveCallDemo } from "@/components/site/live-call-demo";
import { BeforeAfter, CollegesStrip, Comparison } from "@/components/site/landing-extras";
import { PricingCards } from "@/components/site/pricing-cards";
import { Faq } from "@/components/site/faq";
import { JsonLd, faqJsonLd } from "@/components/site/json-ld";
import { buttonClass } from "@/components/ui/button";
import { BRAND } from "@/config/brand";
import { INTERVIEWER } from "@/config/interviewer";
import { ROLES } from "@/config/options";
import { HOME_FAQS, ROLE_PAGES, SITE, TESTIMONIALS } from "@/config/site";
import { HR_SEED, ROLE_SEED } from "@/server/question-seed";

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

const QUESTION_BANK = [...HR_SEED, ...Object.values(ROLE_SEED).flat()];
const ROTATING_ROLES = ["Support", "Sales", "BPO", "IT"];

function Check() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-lime-400)" strokeWidth="3" aria-hidden>
      <path d="M5 12l5 5 9-10" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Eyebrow({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <p className={`inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-widest ${dark ? "text-navy-500" : "text-lime-400"}`}>
      <span className={`h-px w-6 ${dark ? "bg-navy-500" : "bg-lime-400"}`} aria-hidden />
      {children}
    </p>
  );
}

function QuestionChip({ text }: { text: string }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-navy-850 px-4 py-2 text-sm text-mist-300 ring-1 ring-navy-700">
      <span className="size-1.5 rounded-full bg-lime-400" aria-hidden />
      {text}
    </span>
  );
}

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

  const half = Math.ceil(QUESTION_BANK.length / 2);
  const rowA = QUESTION_BANK.slice(0, half).map((q) => q.text);
  const rowB = QUESTION_BANK.slice(half).map((q) => q.text);

  return (
    <>
      <JsonLd data={[orgLd, siteLd, appLd, faqJsonLd(HOME_FAQS)]} />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="aurora" aria-hidden />
        <div className="bg-grid grid-fade absolute inset-0" aria-hidden />
        <div className="relative mx-auto grid max-w-6xl items-center gap-16 px-5 pb-28 pt-12 lg:grid-cols-[1.1fr_1fr] lg:pb-32 lg:pt-20">
          <div className="min-w-0">
            <Link
              href="/signin"
              className="animate-fade-up group inline-flex items-center gap-2 rounded-full bg-navy-800/80 py-1 pl-1 pr-3 text-xs font-semibold text-mist-100 ring-1 ring-navy-600 backdrop-blur transition hover:ring-lime-400/60"
            >
              <span className="rounded-full bg-lime-400 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-navy-900">New</span>
              {INTERVIEWER.name} now asks follow-ups on your answers
              <span className="transition-transform group-hover:translate-x-0.5" aria-hidden>→</span>
            </Link>
            <h1
              className="animate-fade-up text-balance mt-6 font-display text-[2.6rem] font-extrabold leading-[1.04] tracking-tight text-white sm:text-6xl lg:text-[4.2rem]"
              style={{ animationDelay: "80ms" }}
            >
              Practise your{" "}
              <span className="relative inline-flex h-[1.08em] overflow-hidden align-bottom">
                <span className="sr-only">interview</span>
                <span className="word-cycle flex flex-col self-start text-lime-400" aria-hidden>
                  {ROTATING_ROLES.map((r) => (
                    <span key={r} className="block h-[1.08em] shrink-0 whitespace-nowrap">
                      {r}
                    </span>
                  ))}
                </span>
              </span>
              <br />
              interview out loud.{" "}
              <span className="relative inline-block -rotate-1 rounded-xl bg-lime-400 px-3 text-navy-900">Get hired.</span>
            </h1>
            <p className="animate-fade-up mt-6 max-w-xl text-lg leading-relaxed text-mist-300" style={{ animationDelay: "160ms" }}>
              {INTERVIEWER.name}, your AI interviewer, calls you with real questions, listens to your answers and asks
              follow-ups like a real HR round. Then you get exact fixes for grammar, fluency and structure, plus a stronger
              version of your own answer.
            </p>
            <div className="animate-fade-up mt-9 flex flex-wrap items-center gap-3" style={{ animationDelay: "240ms" }}>
              <Link href="/signin" className={buttonClass("primary", "lg", "btn-sheen shadow-[0_18px_40px_-12px_rgb(199_255_38/0.6)]")}>
                Start a free mock interview
              </Link>
              <Link href="#how-it-works" className={buttonClass("secondary", "lg")}>
                See how it works
              </Link>
            </div>
            <ul className="animate-fade-up mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-mist-400" style={{ animationDelay: "320ms" }}>
              {["Free to start", "No card needed", "Voice only, no camera", "Works on your phone"].map((t) => (
                <li key={t} className="inline-flex items-center gap-2">
                  <Check />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="animate-fade-up" style={{ animationDelay: "200ms" }}>
            <LiveCallDemo />
          </div>
        </div>
      </section>

      {/* Question bank marquee */}
      <section aria-labelledby="bank-h" className="border-y border-navy-800 bg-navy-950/60 py-8">
        <h2 id="bank-h" className="mb-5 text-center text-xs font-semibold uppercase tracking-[0.2em] text-mist-500">
          Real questions from HR and role rounds
        </h2>
        <div className="space-y-3">
          <Marquee seconds={70}>
            {rowA.map((t) => (
              <QuestionChip key={t} text={t} />
            ))}
          </Marquee>
          <Marquee seconds={80} reverse>
            {rowB.map((t) => (
              <QuestionChip key={t} text={t} />
            ))}
          </Marquee>
        </div>
      </section>

      {/* Numbers (all true, from the product itself) */}
      <section className="relative">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-px overflow-hidden px-5 py-16 md:grid-cols-4">
          {[
            { value: <CountUp value={QUESTION_BANK.length} />, label: "interview questions in the bank, plus follow-ups made for you" },
            { value: <CountUp value={ROLES.length} />, label: "job roles covered, from support to sales and IT" },
            { value: <CountUp value={5} />, label: "skills scored on every single answer" },
            { value: <><CountUp value={10} /> min</>, label: "for a full mock interview call" },
          ].map((s, i) => (
            <div key={s.label} data-reveal style={{ ["--reveal-delay" as string]: `${i * 90}ms` }} className="px-4 py-6 text-center md:text-left">
              <p className="font-display text-5xl font-extrabold tracking-tight text-white">{s.value}</p>
              <p className="mx-auto mt-2 max-w-[22ch] text-sm leading-snug text-mist-400 md:mx-0">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Problem */}
      <section className="border-y border-navy-800 bg-navy-950">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-24 lg:grid-cols-2">
          <div data-reveal>
            <Eyebrow>The real problem</Eyebrow>
            <h2 className="text-balance mt-3 font-display text-3xl font-bold text-white sm:text-[2.6rem] sm:leading-tight">
              Interviews don&apos;t test what you know. They test how you say it.
            </h2>
            <p className="mt-5 max-w-lg leading-relaxed text-mist-300">
              Most freshers lose interviews in the first two minutes, not because they lack skills, but because nerves,
              grammar slips and rambling answers hide them. The fix is practice that feels real, with feedback that is
              specific.
            </p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {PROBLEMS.map((p, i) => (
              <li
                key={p}
                data-reveal
                style={{ ["--reveal-delay" as string]: `${i * 90}ms` }}
                className="ring-gradient rounded-2xl bg-navy-850 p-5 text-mist-100 transition-transform duration-300 hover:-translate-y-1"
              >
                <span className="mb-3 block font-display text-3xl leading-none text-coral" aria-hidden>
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
      <section id="how-it-works" className="relative scroll-mt-20 overflow-hidden">
        <div className="mx-auto max-w-6xl px-5 py-24">
          <div data-reveal>
            <Eyebrow>How it works</Eyebrow>
            <h2 className="text-balance mt-3 max-w-2xl font-display text-3xl font-bold text-white sm:text-[2.6rem] sm:leading-tight">
              A real interview rehearsal in under ten minutes
            </h2>
          </div>
          <ol className="relative mt-14 grid gap-5 md:grid-cols-3">
            <svg className="pointer-events-none absolute left-0 right-0 top-[34px] hidden h-2 w-full md:block" preserveAspectRatio="none" viewBox="0 0 100 2" aria-hidden>
              <line data-reveal className="draw" style={{ ["--len" as string]: "100" }} x1="8" x2="92" y1="1" y2="1" stroke="var(--color-lime-400)" strokeOpacity="0.5" strokeWidth="0.4" strokeDasharray="100" vectorEffect="non-scaling-stroke" />
            </svg>
            {STEPS.map((s, i) => (
              <li
                key={s.n}
                data-reveal
                style={{ ["--reveal-delay" as string]: `${i * 150}ms` }}
                className="ring-gradient relative rounded-[var(--radius-card)] bg-navy-850 p-7"
              >
                <span className="relative grid size-12 place-items-center rounded-2xl bg-lime-400 font-display text-sm font-extrabold text-navy-900 shadow-[0_0_0_6px_var(--color-navy-900)]">
                  {s.n}
                </span>
                <h3 className="mt-5 font-display text-xl font-bold text-white">{s.title}</h3>
                <p className="mt-3 leading-relaxed text-mist-300">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="relative scroll-mt-20 overflow-hidden border-y border-navy-800 bg-navy-950">
        <div className="aurora opacity-60" aria-hidden />
        <div className="relative mx-auto max-w-6xl px-5 py-24">
          <div data-reveal className="mb-12">
            <Eyebrow>Feedback that actually helps</Eyebrow>
            <h2 className="text-balance mt-3 max-w-2xl font-display text-3xl font-bold text-white sm:text-[2.6rem] sm:leading-tight">
              Know exactly what to fix after every answer
            </h2>
          </div>
          <FeatureBento />
          <p className="mt-8 text-sm text-mist-500">
            Your accent, voice and personality are never scored, only the language and the answer.
          </p>
        </div>
      </section>

      {TESTIMONIALS.length ? (
        <section aria-labelledby="love-h" className="mx-auto max-w-6xl px-5 py-24">
          <h2 id="love-h" data-reveal className="font-display text-3xl font-bold text-white sm:text-[2.6rem]">
            What students say
          </h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {TESTIMONIALS.map((t, i) => (
              <figure key={t.name} data-reveal style={{ ["--reveal-delay" as string]: `${i * 100}ms` }} className="ring-gradient rounded-[var(--radius-card)] bg-navy-850 p-7">
                <blockquote className="leading-relaxed text-mist-100">“{t.quote}”</blockquote>
                <figcaption className="mt-5 text-sm">
                  <span className="font-semibold text-white">{t.name}</span>
                  <span className="text-mist-400"> · {t.detail}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      ) : null}

      {/* Roles */}
      <section id="roles" className="scroll-mt-20">
        <div className="mx-auto max-w-6xl px-5 py-24">
          <div data-reveal>
            <Eyebrow>Built for your first job</Eyebrow>
            <h2 className="text-balance mt-3 max-w-2xl font-display text-3xl font-bold text-white sm:text-[2.6rem] sm:leading-tight">
              Questions for the role you&apos;re applying to
            </h2>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ROLE_PAGES.map((r, i) => (
              <Link
                key={r.slug}
                href={`/interview-practice/${r.slug}`}
                data-reveal
                style={{ ["--reveal-delay" as string]: `${(i % 3) * 90}ms` }}
                className="ring-gradient group relative flex flex-col justify-between overflow-hidden rounded-[var(--radius-card)] bg-navy-850 p-7 transition duration-300 hover:-translate-y-1"
              >
                <span className="absolute -right-10 -top-10 size-32 rounded-full bg-lime-400/0 blur-2xl transition duration-500 group-hover:bg-lime-400/20" aria-hidden />
                <div className="relative">
                  <h3 className="font-display text-xl font-bold text-white">{r.name}</h3>
                  <p className="mt-2 line-clamp-3 leading-relaxed text-mist-400">{r.intro}</p>
                </div>
                <span className="relative mt-6 text-sm font-semibold text-lime-400">
                  Sample questions <span className="inline-block transition-transform group-hover:translate-x-1">→</span>
                </span>
              </Link>
            ))}
            <Link
              href="/signin"
              data-reveal
              style={{ ["--reveal-delay" as string]: "180ms" }}
              className="btn-sheen flex flex-col justify-between rounded-[var(--radius-card)] bg-lime-400 p-7 text-navy-900 transition duration-300 hover:-translate-y-1"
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
          <div data-reveal>
            <Eyebrow>Pricing</Eyebrow>
            <h2 className="text-balance mt-3 max-w-2xl font-display text-3xl font-bold text-white sm:text-[2.6rem] sm:leading-tight">
              Free to start. ₹99 when your interview is close.
            </h2>
          </div>
          <div className="mt-12" data-reveal="scale">
            <PricingCards compact />
          </div>
          <p className="mt-6 text-sm text-mist-500">
            Paid plans aren&apos;t on sale yet. <Link href="/pricing" className="text-lime-400 underline">See full pricing</Link>
          </p>
        </div>
      </section>

      <CollegesStrip />

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20">
        <div className="mx-auto max-w-4xl px-5 py-24">
          <h2 data-reveal className="text-center font-display text-3xl font-bold text-white sm:text-[2.6rem]">Frequently asked questions</h2>
          <div className="mt-10" data-reveal>
            <Faq items={HOME_FAQS} />
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="px-5 pb-24">
        <div data-reveal="scale" className="relative mx-auto max-w-6xl overflow-hidden rounded-[2.2rem] bg-lime-400 px-8 py-16 text-center text-navy-900 sm:py-24">
          <div className="bg-grid absolute inset-0 opacity-60" aria-hidden />
          <div className="float-slow absolute -left-16 -top-16 size-64 rounded-full bg-white/40 blur-3xl" aria-hidden />
          <div className="float absolute -bottom-20 -right-10 size-72 rounded-full bg-lime-300 blur-3xl" aria-hidden />
          <div className="relative">
            <LogoMark size={48} color="var(--color-navy-900)" className="mx-auto" />
            <h2 className="text-balance mx-auto mt-6 max-w-2xl font-display text-3xl font-extrabold sm:text-6xl sm:leading-[1.02]">
              Your next interview could be your first offer.
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-lg text-navy-700">
              Do one practice call today. It takes less time than reading another list of interview tips.
            </p>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <Link href="/signin" className={buttonClass("secondary", "lg", "btn-sheen")}>
                Start practising free
              </Link>
            </div>
            <p className="mt-5 text-sm font-semibold text-navy-700">No card · Voice only · About 10 minutes</p>
          </div>
        </div>
      </section>
    </>
  );
}
