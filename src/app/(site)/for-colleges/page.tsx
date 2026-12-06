import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd, breadcrumbJsonLd } from "@/components/site/json-ld";
import { buttonClass } from "@/components/ui/button";
import { BRAND } from "@/config/brand";
import { INTERVIEWER } from "@/config/interviewer";
import { OG_BASE, SITE } from "@/config/site";

const TITLE = "AI Mock Interviews for Colleges & Placement Cells";
const DESCRIPTION = `Give every student unlimited speaking practice before placement season. ${BRAND.name} runs AI mock interviews with instant feedback on grammar, fluency and answer structure.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/for-colleges" },
  openGraph: { ...OG_BASE, title: TITLE, description: DESCRIPTION, url: "/for-colleges" },
};

const PAINS = [
  ["Trainers can't hear every student", "One trainer and 300 students means a few minutes of mock interview each, if that."],
  ["Practice stops when class ends", "Students rehearse in their heads, then freeze in the real HR round."],
  ["Feedback is too general", "“Improve your communication” doesn't tell a student what to change tomorrow."],
];

const OFFER = [
  ["Practice at any hour", `Students take phone-style mock interviews with ${INTERVIEWER.name} whenever they want, on their own phones.`],
  ["Specific feedback every time", "Exact grammar corrections, filler words, structure coaching and a stronger version of each answer."],
  ["Role-based question sets", "Customer support, sales, BPO/voice process, entry-level IT and general HR rounds."],
  ["Readiness at a glance (planned)", "A dashboard for placement officers showing who is practising and where the batch needs help."],
];

export default function ForCollegesPage() {
  const contact = SITE.supportEmail
    ? `mailto:${SITE.supportEmail}?subject=${encodeURIComponent(`${BRAND.name} for our college`)}`
    : null;
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", url: SITE.url },
          { name: "For colleges", url: `${SITE.url}/for-colleges` },
        ])}
      />
      <section className="bg-grid border-b border-navy-800">
        <div className="mx-auto max-w-5xl px-5 pb-16 pt-14">
          <p className="text-sm font-semibold uppercase tracking-widest text-lime-400">For colleges &amp; training institutes</p>
          <h1 className="text-balance mt-4 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            A mock interviewer for every student, before placement season
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-mist-300">{DESCRIPTION}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            {contact ? (
              <a href={contact} className={buttonClass("primary", "lg")}>
                Talk to us about a batch plan
              </a>
            ) : null}
            <Link href="/signin" className={buttonClass(contact ? "secondary" : "primary", "lg")}>
              Try it yourself, free
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-20 px-5 py-16">
        <section aria-labelledby="pains">
          <h2 id="pains" className="font-display text-2xl font-bold text-white sm:text-3xl">
            Why students who know the answers still don&apos;t get selected
          </h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {PAINS.map(([t, b]) => (
              <div key={t} className="rounded-2xl bg-navy-850 p-6 ring-1 ring-navy-700">
                <h3 className="font-display font-bold text-white">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-mist-400">{b}</p>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="offer">
          <h2 id="offer" className="font-display text-2xl font-bold text-white sm:text-3xl">
            What your students get
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {OFFER.map(([t, b]) => (
              <div key={t} className="rounded-2xl bg-mist-50 p-6 text-navy-900">
                <h3 className="font-display font-bold">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-navy-600">{b}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-[2rem] bg-lime-400 px-8 py-12 text-navy-900">
          <h2 className="text-balance font-display text-2xl font-extrabold sm:text-3xl">Run a pilot with one batch</h2>
          <p className="mt-3 max-w-2xl text-navy-700">
            Students can start on the free plan today. Batch plans with a placement-officer dashboard are coming soon, and
            early partner colleges help shape them.
          </p>
          {contact ? (
            <a href={contact} className={buttonClass("secondary", "lg", "mt-6")}>
              Get in touch
            </a>
          ) : (
            <Link href="/signin" className={buttonClass("secondary", "lg", "mt-6")}>
              Start free
            </Link>
          )}
        </section>
      </div>
    </>
  );
}
