import { INTERVIEWER } from "@/config/interviewer";

/** Feature grid where every tile shows the feature working (illustrative content). */

function Tile({ className = "", delay = 0, children }: { className?: string; delay?: number; children: React.ReactNode }) {
  return (
    <div
      data-reveal
      style={{ ["--reveal-delay" as string]: `${delay}ms` }}
      className={`ring-gradient group relative overflow-hidden rounded-[var(--radius-card)] bg-navy-850 p-6 transition-transform duration-300 hover:-translate-y-1 sm:p-7 ${className}`}
    >
      {children}
    </div>
  );
}

function Title({ eyebrow, title, body }: { eyebrow: string; title: string; body: string }) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-widest text-lime-400">{eyebrow}</p>
      <h3 className="mt-2 font-display text-xl font-bold text-white">{title}</h3>
      <p className="mt-2 leading-relaxed text-mist-400">{body}</p>
    </div>
  );
}

const SKILLS: [string, number][] = [
  ["Grammar", 86],
  ["Fluency", 74],
  ["Clarity", 81],
  ["Structure", 68],
  ["Relevance", 90],
];

export function FeatureBento() {
  return (
    <div className="grid gap-5 md:grid-cols-6">
      {/* Follow-ups */}
      <Tile className="md:col-span-4">
        <div className="grid items-center gap-6 lg:grid-cols-[1fr_1.1fr]">
          <Title
            eyebrow="Adaptive interviewer"
            title="She listens, then digs deeper"
            body={`${INTERVIEWER.name} reacts to what you actually said and asks follow-ups about it, like a real interviewer. Every call is different.`}
          />
          <div className="space-y-2 text-[13px] leading-snug" aria-hidden>
            <p data-reveal style={{ ["--reveal-delay" as string]: "150ms" }} className="max-w-[90%] rounded-2xl rounded-bl-md bg-navy-700 px-3.5 py-2.5 text-mist-50">
              Why do you want to work in sales?
            </p>
            <p data-reveal style={{ ["--reveal-delay" as string]: "450ms" }} className="ml-auto max-w-[90%] rounded-2xl rounded-br-md bg-lime-400 px-3.5 py-2.5 text-navy-900">
              I sold tickets for our college fest and hit 140% of our target…
            </p>
            <p data-reveal style={{ ["--reveal-delay" as string]: "800ms" }} className="max-w-[90%] rounded-2xl rounded-bl-md bg-navy-700 px-3.5 py-2.5 text-mist-50 ring-1 ring-lime-400/50">
              <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-lime-400">Follow-up</span>
              140% is great. What did you change to beat the target?
            </p>
          </div>
        </div>
      </Tile>

      {/* Grammar */}
      <Tile className="md:col-span-2" delay={100}>
        <Title eyebrow="Grammar" title="Exact fixes, not vague tips" body="What you said, what to say instead, and why." />
        <div className="mt-5 space-y-2 rounded-2xl bg-navy-900 p-4 text-sm" aria-hidden>
          {[
            ["myself Priya", "I'm Priya"],
            ["I am completed B.Com", "I completed my B.Com"],
          ].map(([a, b], i) => (
            <p key={a}>
              <span className="relative inline-block text-mist-500">
                {a}
                <span className="loop-strike absolute inset-x-0 top-1/2 h-px bg-coral" style={{ animationDelay: `${i * 0.6}s` }} />
              </span>
              <span className="loop-fix block font-semibold text-lime-400" style={{ animationDelay: `${i * 0.6}s` }}>
                {b}
              </span>
            </p>
          ))}
        </div>
      </Tile>

      {/* Fillers */}
      <Tile className="md:col-span-2" delay={0}>
        <Title eyebrow="Fluency" title="Every filler word, caught" body="See each “umm” and “basically” in your transcript, and your speaking pace." />
        <p className="mt-5 rounded-2xl bg-navy-900 p-4 text-sm leading-relaxed text-mist-300" aria-hidden>
          <span className="loop-flag px-0.5">Umm</span>, so <span className="loop-flag px-0.5" style={{ animationDelay: "0.4s" }}>basically</span> I
          handled the accounts and <span className="loop-flag px-0.5" style={{ animationDelay: "0.8s" }}>like</span> made sure every payment was
          tracked.
          <span className="mt-3 flex gap-4 text-xs text-mist-500">
            <span>
              <b className="text-coral">3</b> fillers
            </span>
            <span>
              <b className="text-white">132</b> words/min
            </span>
          </span>
        </p>
      </Tile>

      {/* Scores */}
      <Tile className="md:col-span-2" delay={100}>
        <Title eyebrow="Scores" title="Five skills, every answer" body="Grammar, fluency, clarity, structure and relevance, scored out of 10." />
        <div className="mt-5 space-y-2.5" aria-hidden>
          {SKILLS.map(([label, v], i) => (
            <div key={label}>
              <div className="flex justify-between text-xs text-mist-400">
                <span>{label}</span>
                <span className="font-semibold text-white">{(v / 10).toFixed(1)}</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-navy-700">
                <div className="grow-in h-full rounded-full bg-gradient-to-r from-lime-500 to-lime-300" style={{ width: `${v}%`, ["--grow-delay" as string]: `${200 + i * 90}ms` }} />
              </div>
            </div>
          ))}
        </div>
      </Tile>

      {/* Better answer */}
      <Tile className="md:col-span-2" delay={200}>
        <Title eyebrow="Model answer" title="Your answer, made stronger" body="Your own facts, rewritten clearly. Listen to it, then practise it." />
        <div className="mt-5 flex items-center gap-3 rounded-2xl bg-lime-400 p-3 text-navy-900" aria-hidden>
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-navy-900 text-lime-400">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4v16l13-8z" /></svg>
          </span>
          <div className="wave flex h-8 flex-1 items-center gap-[3px]">
            {Array.from({ length: 22 }, (_, i) => (
              <span key={i} className="block w-[3px] rounded-full bg-navy-900/70" style={{ height: `${8 + ((i * 11) % 22)}px`, animationDelay: `${(i % 6) * 0.1}s` }} />
            ))}
          </div>
          <span className="text-xs font-bold">0:42</span>
        </div>
      </Tile>

      {/* Progress */}
      <Tile className="md:col-span-4" delay={0}>
        <div className="grid items-center gap-6 lg:grid-cols-[1fr_1.3fr]">
          <Title eyebrow="Progress" title="Watch yourself get better" body="Scores across every call, your streak, and the one thing to focus on next." />
          <svg viewBox="0 0 320 130" className="w-full" aria-hidden>
            <defs>
              <linearGradient id="bento-fill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="rgb(199 255 38 / 0.28)" />
                <stop offset="1" stopColor="rgb(199 255 38 / 0)" />
              </linearGradient>
            </defs>
            {[25, 65, 105].map((y) => (
              <line key={y} x1="0" x2="320" y1={y} y2={y} stroke="var(--color-navy-700)" strokeDasharray="3 5" />
            ))}
            <path d="M0 110 C40 104 50 92 80 90 S130 70 160 72 S215 48 240 44 S290 22 320 16 V130 H0Z" fill="url(#bento-fill)" />
            <path
              className="draw"
              style={{ ["--len" as string]: "420" }}
              d="M0 110 C40 104 50 92 80 90 S130 70 160 72 S215 48 240 44 S290 22 320 16"
              fill="none"
              stroke="var(--color-lime-400)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle cx="320" cy="16" r="5" fill="var(--color-lime-400)" className="glow-pulse" />
            <g fontSize="11" fill="var(--color-mist-400)">
              <text x="4" y="126">Call 1 · 54</text>
              <text x="250" y="40">Call 8 · 83</text>
            </g>
          </svg>
        </div>
      </Tile>

      {/* Privacy + phone */}
      <Tile className="md:col-span-3" delay={0}>
        <div className="flex items-start gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-lime-400/15 text-lime-400">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
              <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
              <path d="M9 12l2 2 4-4" strokeLinecap="round" />
            </svg>
          </span>
          <Title eyebrow="Private" title="Voice only. No camera." body="Your recordings and history are visible only to you. Never public." />
        </div>
      </Tile>
      <Tile className="md:col-span-3" delay={120}>
        <div className="flex items-start gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-periwinkle/15 text-periwinkle">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
              <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
              <path d="M11 18.5h2" strokeLinecap="round" />
            </svg>
          </span>
          <Title eyebrow="Anywhere" title="Works on the phone you have" body="Runs in your browser. Add it to your home screen like an app. Tuned for Indian English." />
        </div>
      </Tile>
    </div>
  );
}
