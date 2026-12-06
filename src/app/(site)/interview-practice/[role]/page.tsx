import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Faq } from "@/components/site/faq";
import { JsonLd, breadcrumbJsonLd, faqJsonLd } from "@/components/site/json-ld";
import { buttonClass } from "@/components/ui/button";
import { INTERVIEWER } from "@/config/interviewer";
import { OG_BASE, ROLE_PAGES, SITE, rolePageBySlug } from "@/config/site";
import { HR_SEED, ROLE_SEED } from "@/server/question-seed";

export function generateStaticParams() {
  return ROLE_PAGES.map((r) => ({ role: r.slug }));
}

export async function generateMetadata({ params }: PageProps<"/interview-practice/[role]">): Promise<Metadata> {
  const page = rolePageBySlug((await params).role);
  if (!page) return {};
  const path = `/interview-practice/${page.slug}`;
  return {
    title: page.metaTitle,
    description: page.metaDescription,
    alternates: { canonical: path },
    openGraph: { ...OG_BASE, type: "article", title: page.metaTitle, description: page.metaDescription, url: path },
  };
}

export default async function RolePage({ params }: PageProps<"/interview-practice/[role]">) {
  const page = rolePageBySlug((await params).role);
  if (!page) notFound();
  const roleQs = ROLE_SEED[page.role];
  const hrQs = HR_SEED.slice(0, 6);
  const url = `${SITE.url}/interview-practice/${page.slug}`;
  const others = ROLE_PAGES.filter((r) => r.slug !== page.slug);

  return (
    <>
      <JsonLd
        data={[
          faqJsonLd(page.faqs),
          breadcrumbJsonLd([
            { name: "Home", url: SITE.url },
            { name: "Interview practice", url: `${SITE.url}/interview-practice` },
            { name: page.name, url },
          ]),
        ]}
      />

      <section className="bg-grid border-b border-navy-800">
        <div className="mx-auto max-w-4xl px-5 pb-16 pt-10">
          <nav aria-label="Breadcrumb" className="text-sm text-mist-400">
            <ol className="flex flex-wrap gap-2">
              <li><Link href="/" className="hover:text-white">Home</Link> /</li>
              <li><Link href="/interview-practice" className="hover:text-white">Interview practice</Link> /</li>
              <li aria-current="page" className="text-mist-100">{page.name}</li>
            </ol>
          </nav>
          <h1 className="text-balance mt-8 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">{page.h1}</h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-mist-300">{page.intro}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/signin" className={buttonClass("primary", "lg")}>
              Practise these questions free
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-4xl space-y-20 px-5 py-16">
        <section aria-labelledby="role-qs">
          <h2 id="role-qs" className="font-display text-2xl font-bold text-white sm:text-3xl">
            {page.name} interview questions and how to answer them
          </h2>
          <ol className="mt-8 space-y-4">
            {roleQs.map((q, i) => (
              <li key={q.text} className="rounded-2xl bg-navy-850 p-6 ring-1 ring-navy-700">
                <h3 className="font-display text-lg font-semibold text-white">
                  <span className="mr-2 text-lime-400">{i + 1}.</span>
                  {q.text}
                </h3>
                <p className="mt-2 leading-relaxed text-mist-300">
                  <span className="font-semibold text-mist-100">How to answer: </span>
                  {q.tip}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="hr-qs">
          <h2 id="hr-qs" className="font-display text-2xl font-bold text-white sm:text-3xl">
            Common HR questions you&apos;ll also be asked
          </h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {hrQs.map((q) => (
              <li key={q.text} className="rounded-2xl bg-navy-850 p-5 ring-1 ring-navy-700">
                <h3 className="font-semibold text-white">{q.text}</h3>
                <p className="mt-2 text-sm leading-relaxed text-mist-400">{q.tip}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="looking-for">
          <h2 id="looking-for" className="font-display text-2xl font-bold text-white sm:text-3xl">
            What interviewers look for
          </h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {page.lookingFor.map((l) => (
              <div key={l.title} className="rounded-2xl bg-mist-50 p-6 text-navy-900">
                <h3 className="font-display font-bold">{l.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-navy-600">{l.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="mistakes">
          <h2 id="mistakes" className="font-display text-2xl font-bold text-white sm:text-3xl">
            Mistakes to avoid
          </h2>
          <ul className="mt-6 space-y-3">
            {page.mistakes.map((m) => (
              <li key={m} className="flex gap-3 leading-relaxed text-mist-300">
                <span aria-hidden className="mt-1 grid size-5 shrink-0 place-items-center rounded-full bg-coral/15 text-xs font-bold text-coral">
                  ✕
                </span>
                {m}
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-[2rem] bg-lime-400 px-8 py-12 text-navy-900">
          <h2 className="text-balance font-display text-2xl font-extrabold sm:text-3xl">
            Reading answers isn&apos;t the same as saying them
          </h2>
          <p className="mt-3 max-w-2xl text-navy-700">
            Take a short practice call with {INTERVIEWER.name}. Answer these {page.name.toLowerCase()} questions out loud and get
            instant feedback on grammar, fluency, clarity and structure.
          </p>
          <Link href="/signin" className={buttonClass("secondary", "lg", "mt-6")}>
            Start a free practice call
          </Link>
        </section>

        <section aria-labelledby="faq">
          <h2 id="faq" className="font-display text-2xl font-bold text-white sm:text-3xl">FAQ</h2>
          <div className="mt-8">
            <Faq items={page.faqs} />
          </div>
        </section>

        <nav aria-labelledby="more-roles">
          <h2 id="more-roles" className="font-display text-xl font-bold text-white">More interview practice</h2>
          <ul className="mt-4 flex flex-wrap gap-3">
            {others.map((r) => (
              <li key={r.slug}>
                <Link
                  href={`/interview-practice/${r.slug}`}
                  className="inline-block rounded-full bg-navy-800 px-4 py-2 text-sm text-mist-100 ring-1 ring-navy-600 hover:ring-lime-400/60"
                >
                  {r.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </>
  );
}
