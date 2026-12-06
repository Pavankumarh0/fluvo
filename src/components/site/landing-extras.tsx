import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { BRAND } from "@/config/brand";

/** "Before / after" demo of the feedback, using an illustrative answer (labelled as an example). */
export function BeforeAfter() {
  return (
    <section id="example" className="scroll-mt-20">
      <div className="mx-auto max-w-6xl px-5 py-24">
        <p data-reveal className="text-sm font-semibold uppercase tracking-widest text-lime-400">See the difference</p>
        <h2 className="text-balance mt-3 max-w-2xl font-display text-3xl font-bold text-white sm:text-4xl">
          From “umm, basically…” to an answer that gets you shortlisted
        </h2>
        <p className="mt-3 text-sm text-mist-500">Example answer to “Tell me about yourself”</p>
        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          <figure data-reveal className="ring-gradient rounded-[var(--radius-card)] bg-navy-850 p-7">
            <figcaption className="flex items-center justify-between">
              <span className="font-display font-bold text-white">What you said</span>
              <span className="rounded-full bg-coral/15 px-3 py-1 text-xs font-bold text-coral">5.4 / 10</span>
            </figcaption>
            <p className="mt-5 leading-relaxed text-mist-300">
              “Umm, myself Priya. Basically I am completed B.Com in 2026 from Mysore. I am having good communication skills
              and, like, I am hard worker. My hobbies are reading and, umm, I want to join your company because it is
              good company.”
            </p>
            <ul className="mt-6 space-y-2 text-sm">
              {[
                ["“myself Priya”", "“I'm Priya”"],
                ["“I am completed”", "“I completed”"],
                ["“I am having”", "“I have”"],
              ].map(([a, b]) => (
                <li key={a} className="flex flex-wrap gap-2">
                  <span className="text-mist-500 line-through">{a}</span>
                  <span aria-hidden className="text-mist-500">→</span>
                  <span className="font-semibold text-lime-400">{b}</span>
                </li>
              ))}
              <li className="text-mist-400">4 filler words · no example to back up “hard worker”</li>
            </ul>
          </figure>
          <figure data-reveal style={{ ["--reveal-delay" as string]: "150ms" }} className="rounded-[var(--radius-card)] bg-lime-400 p-7 text-navy-900 shadow-[0_30px_60px_-30px_rgb(199_255_38/0.5)]">
            <figcaption className="flex items-center justify-between">
              <span className="font-display font-bold">Your stronger version</span>
              <span className="rounded-full bg-navy-900 px-3 py-1 text-xs font-bold text-lime-400">Practise this</span>
            </figcaption>
            <p className="mt-5 leading-relaxed">
              “I&apos;m Priya. I completed my B.Com in Mysore this year. During college I managed the accounts for our
              fest, which taught me to stay organised under deadlines. I enjoy explaining things clearly to people, so a
              customer support role is a natural next step, and I&apos;d like to grow with a team like yours.”
            </p>
            <p className="mt-6 text-sm text-navy-700">
              Same person, same facts. Clear structure: present, past, future. One real example. No fillers.
            </p>
          </figure>
        </div>
      </div>
    </section>
  );
}

const ROWS: [string, boolean, boolean, boolean][] = [
  ["Practise out loud, like the real round", true, false, true],
  ["Available any time, as often as you need", true, true, false],
  ["Exact grammar and filler-word corrections", true, false, false],
  ["A stronger version of your own answer", true, false, false],
  ["No judgement, no embarrassment", true, true, false],
  ["Free to start", true, true, true],
];

/** Honest, general comparison with the ways freshers usually prepare. */
export function Comparison() {
  const Mark = ({ on }: { on: boolean }) =>
    on ? (
      <span className="font-bold text-lime-400" aria-label="Yes">✓</span>
    ) : (
      <span className="text-mist-500" aria-label="No">-</span>
    );
  return (
    <section className="border-y border-navy-800 bg-navy-950">
      <div className="mx-auto max-w-5xl px-5 py-24">
        <h2 className="text-balance text-center font-display text-3xl font-bold text-white sm:text-4xl">
          Why practise with {BRAND.name}?
        </h2>
        <div data-reveal className="mt-12 overflow-x-auto rounded-[var(--radius-card)] ring-1 ring-navy-700">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-navy-850 font-display text-white">
              <tr>
                <th scope="col" className="p-4 font-semibold"><span className="sr-only">Feature</span></th>
                <th scope="col" className="p-4 text-center font-bold text-lime-400">{BRAND.name}</th>
                <th scope="col" className="p-4 text-center font-semibold">Reading tips online</th>
                <th scope="col" className="p-4 text-center font-semibold">Mock with a friend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-800">
              {ROWS.map(([label, a, b, c]) => (
                <tr key={label}>
                  <th scope="row" className="p-4 font-medium text-mist-100">{label}</th>
                  <td className="bg-lime-400/5 p-4 text-center"><Mark on={a} /></td>
                  <td className="p-4 text-center"><Mark on={b} /></td>
                  <td className="p-4 text-center"><Mark on={c} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export function CollegesStrip() {
  return (
    <section className="px-5 pb-24">
      <div data-reveal className="ring-gradient mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 rounded-[var(--radius-card)] bg-navy-850 p-8 md:flex-row md:items-center">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-lime-400">For colleges &amp; placement cells</p>
          <h2 className="mt-2 font-display text-2xl font-bold text-white">Get your whole batch interview-ready</h2>
          <p className="mt-2 max-w-xl text-mist-400">
            Give every student a mock interviewer they can practise with any time, with feedback your trainers can build on.
          </p>
        </div>
        <Link href="/for-colleges" className={buttonClass("secondary", "lg", "shrink-0")}>
          Learn more
        </Link>
      </div>
    </section>
  );
}
