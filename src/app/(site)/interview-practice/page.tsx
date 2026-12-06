import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd, breadcrumbJsonLd } from "@/components/site/json-ld";
import { buttonClass } from "@/components/ui/button";
import { OG_BASE, ROLE_PAGES, SITE } from "@/config/site";
import { HR_SEED } from "@/server/question-seed";

const TITLE = "Interview Questions & Answers for Freshers, by Role";
const DESCRIPTION =
  "Common interview questions for customer support, sales, BPO, IT and fresher roles, with tips on how to answer. Then practise them out loud with an AI interviewer.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/interview-practice" },
  openGraph: { ...OG_BASE, title: TITLE, description: DESCRIPTION, url: "/interview-practice" },
};

export default function InterviewPracticeHub() {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", url: SITE.url },
          { name: "Interview practice", url: `${SITE.url}/interview-practice` },
        ])}
      />
      <section className="bg-grid border-b border-navy-800">
        <div className="mx-auto max-w-5xl px-5 pb-16 pt-14">
          <h1 className="text-balance font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Interview questions for freshers, by role
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-mist-300">
            The questions recruiters really ask for entry-level jobs, what they want to hear, and the mistakes to avoid.
            Pick your role, then practise answering out loud.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-20 px-5 py-16">
        <ul className="grid gap-4 sm:grid-cols-2">
          {ROLE_PAGES.map((r) => (
            <li key={r.slug}>
              <Link
                href={`/interview-practice/${r.slug}`}
                className="group block h-full rounded-[var(--radius-card)] bg-navy-850 p-7 ring-1 ring-navy-700 transition hover:ring-lime-400/60"
              >
                <h2 className="font-display text-xl font-bold text-white">{r.h1}</h2>
                <p className="mt-2 leading-relaxed text-mist-400">{r.metaDescription}</p>
                <span className="mt-5 inline-block text-sm font-semibold text-lime-400">
                  See questions <span className="inline-block transition-transform group-hover:translate-x-1">→</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <section aria-labelledby="hr">
          <h2 id="hr" className="font-display text-2xl font-bold text-white sm:text-3xl">
            10 HR questions every fresher should prepare
          </h2>
          <ol className="mt-8 space-y-3">
            {HR_SEED.map((q, i) => (
              <li key={q.text} className="rounded-2xl bg-navy-850 p-5 ring-1 ring-navy-700">
                <h3 className="font-semibold text-white">
                  <span className="mr-2 text-lime-400">{i + 1}.</span>
                  {q.text}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-mist-400">{q.tip}</p>
              </li>
            ))}
          </ol>
          <Link href="/signin" className={buttonClass("primary", "lg", "mt-10")}>
            Practise them out loud, free
          </Link>
        </section>
      </div>
    </>
  );
}
