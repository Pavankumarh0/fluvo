"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import { LogoMark } from "@/components/brand/logo";
import { InviteCard } from "@/components/invite-card";
import { CountUp } from "@/components/motion/count-up";
import { SessionCard } from "@/components/session-card";
import { ButtonLink } from "@/components/ui/button";
import { scoreTone } from "@/components/ui/score";
import { EmptyState, ErrorState, SkeletonCard } from "@/components/ui/states";
import { PlanBadge, callsLeft, resetLabel, useNow } from "@/components/usage-limits";
import { INTERVIEWER } from "@/config/interviewer";
import { FOCUS_AREAS, INTERVIEW_TYPES, ROLES, SCORE_DIMENSIONS, labelFor } from "@/config/options";
import { useApi } from "@/hooks/use-api";
import { greeting } from "@/lib/format";
import { dailyRecommendation } from "@/lib/recommendation";
import type { Progress, ProgressPoint, SessionSummary, UsageStatus } from "@/lib/types";

/* Illustrative previews for brand-new accounts (clearly labelled "Example"). */
const EXAMPLE_TREND = [54, 58, 57, 63, 66, 71, 74, 79];
const EXAMPLE_SKILLS: Record<string, number> = { grammar: 7.4, fluency: 6.2, clarity: 7.9, structure: 5.8, relevance: 8.3 };

const delay = (ms: number) => ({ animationDelay: `${ms}ms` });

function Icon({ d, className = "" }: { d: string; className?: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d={d} />
    </svg>
  );
}

function Stat({ value, label, icon, tone, ms }: { value: React.ReactNode; label: string; icon: string; tone: string; ms: number }) {
  return (
    <div className="ring-gradient animate-fade-up relative overflow-hidden rounded-3xl bg-navy-850 p-4" style={delay(ms)}>
      <span className={`grid size-9 place-items-center rounded-xl ${tone}`}>
        <Icon d={icon} />
      </span>
      <p className="mt-3 font-display text-[1.7rem] font-extrabold leading-none text-white">{value}</p>
      <p className="mt-1.5 text-xs text-mist-400">{label}</p>
    </div>
  );
}

function ExampleBadge() {
  return <span className="rounded-full bg-navy-700 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-mist-300">Example</span>;
}

function TrendCard({ trend, ms }: { trend: ProgressPoint[]; ms: number }) {
  const real = trend.length >= 2;
  const values = real ? trend.slice(-12).map((p) => p.overall) : EXAMPLE_TREND;
  const W = 320;
  const H = 170;
  // Zoom the y-axis to the data so real improvement is visible.
  const lo = Math.max(0, Math.min(...values) - 10);
  const hi = Math.min(100, Math.max(...values) + 10);
  const x = (i: number) => (i / (values.length - 1)) * W;
  const y = (v: number) => 10 + (1 - (v - lo) / Math.max(1, hi - lo)) * (H - 20);
  const line = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const first = values[0];
  const last = values[values.length - 1];
  const delta = last - first;

  return (
    <section className="ring-gradient animate-fade-up relative flex flex-col overflow-hidden rounded-[2rem] bg-navy-850 p-5" style={delay(ms)} aria-labelledby="trend-h">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="trend-h" className="font-display text-lg font-bold text-white">Score trend</h2>
          <p className="text-xs text-mist-400">{real ? `Your last ${values.length} answers` : "Finish a call to see your own trend"}</p>
        </div>
        {real ? (
          <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${delta >= 0 ? "bg-lime-400/15 text-lime-400" : "bg-coral/15 text-coral"}`}>
            {delta >= 0 ? "▲" : "▼"} {Math.abs(delta)} pts
          </span>
        ) : (
          <ExampleBadge />
        )}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className={`mt-auto w-full pt-4 ${real ? "" : "opacity-50"}`} role="img" aria-label={real ? `Score went from ${first} to ${last}.` : "Example trend"}>
        <defs>
          <linearGradient id="home-trend" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="rgb(199 255 38 / 0.3)" />
            <stop offset="1" stopColor="rgb(199 255 38 / 0)" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1="0" x2={W} y1={10 + f * (H - 20)} y2={10 + f * (H - 20)} stroke="var(--color-navy-700)" strokeDasharray="3 5" />
        ))}
        <path d={`${line} L${W} ${H} L0 ${H}Z`} fill="url(#home-trend)" className="animate-fade-up" style={delay(ms + 500)} />
        <path d={line} className="draw draw-now" style={{ ["--len" as string]: "700", animationDelay: `${ms + 150}ms` }} fill="none" stroke="var(--color-lime-400)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(values.length - 1)} cy={y(last)} r="5" fill="var(--color-lime-400)" className="glow-pulse" />
      </svg>
    </section>
  );
}

function SkillsCard({ progress, ms }: { progress: Progress | null; ms: number }) {
  const real = Boolean(progress?.averageScores);
  const focus = progress?.improvementAreas?.[0];
  return (
    <section className="ring-gradient animate-fade-up relative overflow-hidden rounded-[2rem] bg-navy-850 p-5" style={delay(ms)} aria-labelledby="skills-h">
      <div className="flex items-start justify-between">
        <div>
          <h2 id="skills-h" className="font-display text-lg font-bold text-white">Your skills</h2>
          <p className="text-xs text-mist-400">{real ? "Average across your answers, out of 10" : "Scored on every answer you give"}</p>
        </div>
        {real ? null : <ExampleBadge />}
      </div>
      <div className={`mt-4 space-y-3 ${real ? "" : "opacity-50"}`}>
        {SCORE_DIMENSIONS.map((d, i) => {
          const v = real ? progress!.averageScores![d.id] : EXAMPLE_SKILLS[d.id];
          return (
            <div key={d.id}>
              <div className="flex justify-between text-xs">
                <span className="text-mist-300">{d.label}</span>
                <span className="font-display font-bold text-white">{v.toFixed(1)}</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-navy-700">
                <div
                  className="grow-x h-full rounded-full"
                  style={{ width: `${v * 10}%`, background: scoreTone(v * 10), animationDelay: `${ms + 150 + i * 90}ms` }}
                />
              </div>
            </div>
          );
        })}
      </div>
      {real && focus ? (
        <p className="mt-4 rounded-2xl bg-navy-900 px-3 py-2.5 text-xs text-mist-300">
          <span className="font-semibold text-lime-400">Focus next:</span> {labelFor(FOCUS_AREAS, focus.id)}
        </p>
      ) : null}
    </section>
  );
}

function GoalRing({ usage, ms }: { usage: UsageStatus | null; ms: number }) {
  const now = useNow();
  const limit = usage ? Math.max(1, usage.window.limits.sessions) : 1;
  const used = usage ? Math.min(limit, usage.window.used.sessions) : 0;
  const left = usage ? callsLeft(usage) : null;
  const frac = used / limit;
  const R = 34;
  const C = 2 * Math.PI * R;
  const out = left === 0;
  return (
    <section className="ring-gradient animate-fade-up rounded-[2rem] bg-navy-850 p-5" style={delay(ms)} aria-labelledby="goal-h">
      <div className="flex items-center gap-4">
        <svg width="84" height="84" viewBox="0 0 84 84" className="shrink-0 -rotate-90" aria-hidden>
          <circle cx="42" cy="42" r={R} fill="none" stroke="var(--color-navy-700)" strokeWidth="8" />
          <circle
            cx="42"
            cy="42"
            r={R}
            fill="none"
            stroke={out ? "var(--color-warning)" : "var(--color-lime-400)"}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${C * Math.max(frac, 0.02)} ${C}`}
            className="draw-now"
            style={{ ["--len" as string]: `${C * Math.max(frac, 0.02)}`, animationDelay: `${ms + 200}ms` }}
          />
        </svg>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 id="goal-h" className="font-display text-base font-bold text-white">
              {left == null ? "Your practice limit" : out ? "Limit reached" : `${left} ${left === 1 ? "call" : "calls"} left`}
            </h2>
            {usage ? <PlanBadge plan={usage.plan} /> : null}
          </div>
          <p className="mt-1 text-xs leading-snug text-mist-400">
            {usage ? `${used} of ${limit} used this ${usage.window.hours}-hour window` : "Loading your allowance…"}
            {usage && usage.bonusSessions > 0 ? ` · ${usage.bonusSessions} bonus` : ""}
          </p>
          {usage ? (
            <p className="mt-2 text-xs font-semibold text-lime-400">
              {out && usage.weekly.used >= usage.weekly.limit
                ? resetLabel(usage.weekly.resetsAt, now)
                : resetLabel(usage.window.resetsAt, now, `${usage.window.hours}-hour window starts on your next call`)}
            </p>
          ) : null}
        </div>
      </div>
      {usage?.plan === "free" ? (
        <Link
          href="/upgrade"
          className={`mt-4 flex items-center justify-between rounded-2xl px-4 py-2.5 text-sm font-semibold transition-colors ${
            out ? "btn-sheen bg-lime-400 text-navy-900 hover:bg-lime-300" : "bg-navy-800 text-mist-100 ring-1 ring-navy-600 hover:bg-navy-700"
          }`}
        >
          <span>{out ? "Keep practising with Sprint" : "Want more calls?"}</span>
          <span className="font-bold">Upgrade →</span>
        </Link>
      ) : null}
    </section>
  );
}

const QUICK = [
  { id: "hr", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1.5-4 4.5-6 8-6s6.5 2 8 6", tone: "bg-lime-400/15 text-lime-400" },
  { id: "role", icon: "M4 8h16v11H4zM9 8V5h6v3", tone: "bg-periwinkle/15 text-periwinkle" },
  { id: "mixed", icon: "M4 7h11M4 12h16M4 17h8M18 5l2 2-2 2", tone: "bg-sky/15 text-sky" },
] as const;

export function Home() {
  const { profile, user } = useAuth();
  const progress = useApi<{ progress: Progress }>("/api/progress");
  const sessions = useApi<{ sessions: SessionSummary[] }>("/api/sessions");
  const usage = useApi<{ usage: UsageStatus }>("/api/usage");
  const name = (profile?.displayName ?? user?.displayName ?? "").split(" ")[0];
  const p = progress.data?.progress ?? null;
  const rec = dailyRecommendation(profile?.difficulty ?? null, p);
  const recent = sessions.data?.sessions.slice(0, 4) ?? [];
  const startHref = `/practice/new?type=${rec.interviewType}&count=${rec.questionCount}`;
  const u = usage.data?.usage ?? null;

  return (
    <div className="space-y-6">
      <header className="animate-fade-up flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-lime-300 to-lime-500 font-display text-lg font-extrabold text-navy-900 shadow-[0_10px_30px_-10px_rgb(199_255_38/0.7)]" aria-hidden>
            {(name || "?").slice(0, 1).toUpperCase()}
          </div>
          <div>
            <p className="text-sm text-mist-400">{greeting()}</p>
            <p className="font-display text-xl font-bold text-white">{name || "there"} 👋</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {u?.plan === "free" ? (
            <Link href="/upgrade" className="hidden rounded-full bg-lime-400 px-3 py-1.5 text-sm font-bold text-navy-900 transition-colors hover:bg-lime-300 sm:inline">
              Upgrade
            </Link>
          ) : null}
          {u && u.bonusSessions > 0 ? (
            <span className="hidden rounded-full bg-lime-400/10 px-3 py-1.5 text-sm font-semibold text-lime-300 ring-1 ring-lime-400/30 sm:inline">🎁 {u.bonusSessions} bonus</span>
          ) : null}
          <span className="rounded-full bg-navy-800 px-3 py-1.5 text-sm font-semibold text-white ring-1 ring-navy-600" aria-label={`${p?.streakDays ?? 0} day streak`}>
            🔥 {p?.streakDays ?? 0}
          </span>
        </div>
      </header>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_21rem] xl:items-start">
        <div className="min-w-0 space-y-6">
          {/* Hero */}
          <section aria-labelledby="today" className="animate-fade-up relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-lime-300 via-lime-400 to-lime-500 p-6 text-navy-900 sm:p-7" style={delay(60)}>
            <div className="bg-grid absolute inset-0 opacity-40" aria-hidden />
            <LogoMark size={200} color="rgb(8 13 43 / 0.06)" className="float-slow absolute -right-10 -top-8" />
            <div className="relative grid items-center gap-6 sm:grid-cols-[1fr_auto]">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest opacity-70">Today&apos;s practice</p>
                <h1 id="today" className="mt-2 max-w-[18ch] font-display text-[1.9rem] font-extrabold leading-[1.06] sm:text-[2.2rem]">
                  {p && p.sessionsCount > 0 ? "Keep your voice warmed up" : "Your first mock interview"}
                </h1>
                <p className="mt-3 max-w-[40ch] text-[15px] leading-snug opacity-80">{rec.tip}</p>
                <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
                  <span className="rounded-full bg-navy-900/10 px-3 py-1">{labelFor(ROLES, profile?.role)}</span>
                  <span className="rounded-full bg-navy-900/10 px-3 py-1">{labelFor(INTERVIEW_TYPES, rec.interviewType)}</span>
                  <span className="rounded-full bg-navy-900/10 px-3 py-1">{rec.questionCount} topics · ~{rec.questionCount * 3} min</span>
                </div>
                <Link
                  href={startHref}
                  className="btn-sheen mt-6 inline-flex h-14 items-center gap-3 rounded-full bg-navy-900 pl-6 pr-2 font-display font-semibold text-white shadow-[0_14px_30px_-12px_rgb(8_13_43/0.8)] transition hover:bg-navy-800"
                >
                  Call {INTERVIEWER.name} now
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-lime-400 text-navy-900" aria-hidden>→</span>
                </Link>
              </div>
              {/* Mic orb */}
              <Link href={startHref} aria-label="Start practice call" className="relative mx-auto hidden size-32 place-items-center sm:grid">
                <span className="animate-pulse-ring absolute inset-0 rounded-full bg-navy-900/25" />
                <span className="animate-pulse-ring absolute inset-0 rounded-full bg-navy-900/20" style={{ animationDelay: "0.8s" }} />
                <span className="relative grid size-24 place-items-center rounded-full bg-navy-900 text-lime-400 shadow-2xl transition hover:scale-105">
                  <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                    <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
                    <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
                  </svg>
                </span>
              </Link>
            </div>
          </section>

          {/* Stats */}
          {progress.error && !p ? (
            <ErrorState message={progress.error} onRetry={progress.reload} />
          ) : progress.loading && !p ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[0, 1, 2, 3].map((i) => <SkeletonCard key={i} className="h-28" />)}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat ms={120} value={<CountUp value={p?.sessionsCount ?? 0} />} label="Practice calls" icon="M6 3h4l2 5-2.5 1.5a11 11 0 0 0 5 5L16 12l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2z" tone="bg-lime-400/15 text-lime-400" />
              <Stat ms={170} value={<CountUp value={p?.questionsCompleted ?? 0} />} label="Questions answered" icon="M8 10h8M8 14h5M21 12a9 9 0 0 1-13.5 7.8L3 21l1.2-4.5A9 9 0 1 1 21 12z" tone="bg-periwinkle/15 text-periwinkle" />
              <Stat ms={220} value={p?.averageOverall != null ? <CountUp value={p.averageOverall} /> : "—"} label="Average score" icon="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z" tone="bg-sky/15 text-sky" />
              <Stat ms={270} value={<><CountUp value={p?.streakDays ?? 0} /><span className="text-base font-bold text-mist-400"> d</span></>} label="Day streak" icon="M12 3c1 3 4 4.5 4 8.5a4 4 0 0 1-8 0c0-1.5.6-2.6 1.5-3.5C10 10 11 9 12 3z" tone="bg-coral/15 text-coral" />
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <TrendCard trend={p?.trend ?? []} ms={320} />
            <SkillsCard progress={p} ms={380} />
          </div>

          {/* Quick practice */}
          <section aria-labelledby="quick-h" className="animate-fade-up" style={delay(440)}>
            <h2 id="quick-h" className="mb-3 font-display text-xl font-bold text-white">Quick practice</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {QUICK.map((q) => {
                const t = INTERVIEW_TYPES.find((x) => x.id === q.id)!;
                return (
                  <Link
                    key={q.id}
                    href={`/practice/new?type=${q.id}&count=5`}
                    className="ring-gradient group relative flex items-center gap-3 rounded-3xl bg-navy-850 p-4 transition duration-300 hover:-translate-y-0.5 sm:flex-col sm:items-start sm:gap-0"
                  >
                    <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ${q.tone}`}>
                      <Icon d={q.icon} />
                    </span>
                    <span className="min-w-0 flex-1 sm:mt-3">
                      <span className="block font-semibold text-white">{t.label}</span>
                      <span className="block text-xs leading-snug text-mist-400">{t.blurb}</span>
                    </span>
                    <span className="text-mist-500 transition-transform group-hover:translate-x-1 group-hover:text-lime-400 sm:absolute sm:right-4 sm:top-5" aria-hidden>→</span>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Recent sessions */}
          <section aria-labelledby="recent" className="animate-fade-up" style={delay(500)}>
            <div className="mb-3 flex items-baseline justify-between">
              <h2 id="recent" className="font-display text-xl font-bold text-white">Recent calls</h2>
              {recent.length ? <Link href="/history" className="text-sm font-semibold text-lime-400 hover:underline">View all</Link> : null}
            </div>
            {sessions.loading && !sessions.data ? (
              <div className="space-y-3"><SkeletonCard className="h-24" /><SkeletonCard className="h-24" /></div>
            ) : sessions.error ? (
              <ErrorState message={sessions.error} onRetry={sessions.reload} />
            ) : recent.length === 0 ? (
              <EmptyState
                title="No calls yet"
                message={`Your first call takes about 10 minutes. ${INTERVIEWER.name} asks, listens and follows up, then you get your scores.`}
                action={<ButtonLink href={startHref}>Start your first call</ButtonLink>}
              />
            ) : (
              <div className="grid gap-3 lg:grid-cols-2">{recent.map((s) => <SessionCard key={s.id} s={s} />)}</div>
            )}
          </section>
        </div>

        <aside className="space-y-6 xl:sticky xl:top-10">
          <GoalRing usage={u} ms={140} />
          <div className="animate-fade-up" style={delay(200)}>
            <InviteCard compact />
          </div>
          <Link
            href="/progress"
            className="ring-gradient animate-fade-up group flex items-center justify-between rounded-[2rem] bg-navy-850 p-5 transition hover:-translate-y-0.5"
            style={delay(260)}
          >
            <span>
              <span className="block font-display font-bold text-white">Full progress report</span>
              <span className="block text-xs text-mist-400">Every score, every call, your focus areas</span>
            </span>
            <span className="grid size-10 place-items-center rounded-full bg-navy-700 text-lime-400 transition group-hover:bg-lime-400 group-hover:text-navy-900" aria-hidden>→</span>
          </Link>
        </aside>
      </div>
    </div>
  );
}
