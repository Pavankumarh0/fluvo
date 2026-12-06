"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import { LogoMark } from "@/components/brand/logo";
import { InviteCard } from "@/components/invite-card";
import { SessionCard } from "@/components/session-card";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, ErrorState, SkeletonCard } from "@/components/ui/states";
import { INTERVIEW_TYPES, ROLES, labelFor } from "@/config/options";
import { useApi } from "@/hooks/use-api";
import { greeting } from "@/lib/format";
import { dailyRecommendation } from "@/lib/recommendation";
import type { Progress, SessionSummary } from "@/lib/types";

function Stat({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <div className="rounded-3xl bg-navy-850 p-4 ring-1 ring-navy-700">
      <p className="font-display text-2xl font-extrabold text-white">{value}</p>
      <p className="mt-0.5 text-xs text-mist-400">{label}</p>
    </div>
  );
}

export function Home() {
  const { profile, user } = useAuth();
  const progress = useApi<{ progress: Progress }>("/api/progress");
  const sessions = useApi<{ sessions: SessionSummary[] }>("/api/sessions");
  const name = (profile?.displayName ?? user?.displayName ?? "").split(" ")[0];
  const p = progress.data?.progress ?? null;
  const rec = dailyRecommendation(profile?.difficulty ?? null, p);
  const recent = sessions.data?.sessions.slice(0, 3) ?? [];
  const startHref = `/practice/new?type=${rec.interviewType}&count=${rec.questionCount}`;

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between animate-fade-up">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-lime-400 font-display text-lg font-extrabold text-navy-900" aria-hidden>
            {(name || "?").slice(0, 1).toUpperCase()}
          </div>
          <div>
            <p className="text-sm text-mist-400">{greeting()}</p>
            <p className="font-display text-lg font-bold text-white">{name || "there"}</p>
          </div>
        </div>
        {p && p.streakDays > 0 ? (
          <span className="rounded-full bg-navy-800 px-3 py-1.5 text-sm font-semibold text-white ring-1 ring-navy-600" aria-label={`${p.streakDays} day streak`}>
            🔥 {p.streakDays}
          </span>
        ) : null}
      </header>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start">
        <div className="min-w-0 space-y-8">
      {/* Hero: daily practice */}
      <section
        aria-labelledby="today"
        className="relative overflow-hidden rounded-[2rem] bg-lime-400 p-6 text-navy-900 animate-fade-up"
        style={{ animationDelay: "60ms" }}
      >
        <LogoMark size={180} color="rgb(8 13 43 / 0.07)" className="absolute -right-8 -top-6" />
        <p className="text-xs font-bold uppercase tracking-widest opacity-70">Today&apos;s practice</p>
        <h1 id="today" className="mt-2 max-w-[16ch] font-display text-[1.9rem] font-extrabold leading-[1.08]">
          {p && p.sessionsCount > 0 ? "Keep your voice warmed up" : "Your first mock interview"}
        </h1>
        <p className="mt-3 max-w-[34ch] text-[15px] leading-snug opacity-80">{rec.tip}</p>
        <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
          <span className="rounded-full bg-navy-900/10 px-3 py-1">{labelFor(ROLES, profile?.role)}</span>
          <span className="rounded-full bg-navy-900/10 px-3 py-1">{labelFor(INTERVIEW_TYPES, rec.interviewType)}</span>
          <span className="rounded-full bg-navy-900/10 px-3 py-1">{rec.questionCount} questions · ~{rec.questionCount * 2} min</span>
        </div>
        <Link
          href={startHref}
          className="mt-6 inline-flex h-14 items-center gap-3 rounded-full bg-navy-900 pl-6 pr-2 font-display font-semibold text-white transition hover:bg-navy-800"
        >
          Start practice
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-lime-400 text-navy-900" aria-hidden>→</span>
        </Link>
      </section>

      {/* Progress snapshot */}
      <section aria-labelledby="snapshot">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 id="snapshot" className="font-display text-xl font-bold text-white">Your progress</h2>
          <Link href="/progress" className="text-sm font-semibold text-lime-400 hover:underline">See all</Link>
        </div>
        {progress.loading && !p ? (
          <div className="grid grid-cols-3 gap-3"><SkeletonCard className="h-20" /><SkeletonCard className="h-20" /><SkeletonCard className="h-20" /></div>
        ) : progress.error ? (
          <ErrorState message={progress.error} onRetry={progress.reload} />
        ) : (
          <div className="grid grid-cols-3 gap-3">
            <Stat value={p?.sessionsCount ?? 0} label="Sessions" />
            <Stat value={p?.questionsCompleted ?? 0} label="Questions" />
            <Stat value={p?.averageOverall ?? "—"} label="Avg score" />
          </div>
        )}
      </section>

      {/* Recent sessions */}
      <section aria-labelledby="recent">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 id="recent" className="font-display text-xl font-bold text-white">Recent sessions</h2>
          {recent.length ? <Link href="/history" className="text-sm font-semibold text-lime-400 hover:underline">History</Link> : null}
        </div>
        {sessions.loading && !sessions.data ? (
          <div className="space-y-3"><SkeletonCard className="h-24" /><SkeletonCard className="h-24" /></div>
        ) : sessions.error ? (
          <ErrorState message={sessions.error} onRetry={sessions.reload} />
        ) : recent.length === 0 ? (
          <EmptyState
            title="No sessions yet"
            message="Your first session takes about 6 minutes. Answer 3 questions out loud and get instant feedback."
            action={<ButtonLink href={startHref}>Start your first session</ButtonLink>}
          />
        ) : (
          <div className="space-y-3">{recent.map((s) => <SessionCard key={s.id} s={s} />)}</div>
        )}
      </section>
        </div>
        <aside className="space-y-4 xl:sticky xl:top-10">
          <InviteCard compact />
        </aside>
      </div>
    </div>
  );
}
