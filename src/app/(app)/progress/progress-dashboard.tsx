"use client";

import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { ScoreBar } from "@/components/ui/score";
import { EmptyState, ErrorState, SkeletonCard } from "@/components/ui/states";
import { FOCUS_AREAS, SCORE_DIMENSIONS, labelFor } from "@/config/options";
import { useApi } from "@/hooks/use-api";
import type { Progress, ProgressPoint } from "@/lib/types";

const SERIES = [
  { key: "overall", label: "Overall", color: "var(--color-lime-400)", width: 3 },
  { key: "languageScore", label: "Language", color: "var(--color-periwinkle)", width: 1.5 },
  { key: "answerScore", label: "Answer", color: "var(--color-sky)", width: 1.5 },
] as const;

/** Score trend: one point per evaluated answer, 0–100. */
function TrendChart({ points }: { points: ProgressPoint[] }) {
  const W = 320;
  const H = 150;
  const pad = { l: 26, r: 8, t: 10, b: 18 };
  const x = (i: number) => pad.l + (points.length === 1 ? (W - pad.l - pad.r) / 2 : (i / (points.length - 1)) * (W - pad.l - pad.r));
  const y = (v: number) => pad.t + (1 - v / 100) * (H - pad.t - pad.b);
  const line = (k: (typeof SERIES)[number]["key"]) => points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p[k]).toFixed(1)}`).join(" ");
  const first = points[0]?.overall ?? 0;
  const last = points[points.length - 1]?.overall ?? 0;

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Score trend over your last ${points.length} answers, from ${first} to ${last}.`}>
        {[0, 50, 100].map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke="var(--color-navy-700)" strokeDasharray={v === 50 ? "3 4" : undefined} />
            <text x={pad.l - 6} y={y(v) + 3.5} textAnchor="end" fontSize="9" fill="var(--color-mist-500)">{v}</text>
          </g>
        ))}
        <path d={`${line("overall")} L${x(points.length - 1)} ${y(0)} L${x(0)} ${y(0)}Z`} fill="rgb(199 255 38 / 0.08)" />
        {[...SERIES].reverse().map((s) => (
          <path key={s.key} d={line(s.key)} fill="none" stroke={s.color} strokeWidth={s.width} strokeLinejoin="round" strokeLinecap="round" />
        ))}
        {points.map((p, i) => (
          <circle key={i} cx={x(i)} cy={y(p.overall)} r={i === points.length - 1 ? 4 : 2.5} fill="var(--color-lime-400)">
            <title>{`${new Date(p.at).toLocaleDateString()}: ${p.overall}`}</title>
          </circle>
        ))}
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-4 text-xs text-mist-400">
        {SERIES.map((s) => (
          <span key={s.key} className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 rounded" style={{ background: s.color }} aria-hidden />
            {s.label}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}

function Stat({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <div className="rounded-3xl bg-navy-850 p-4 ring-1 ring-navy-700">
      <p className="font-display text-3xl font-extrabold text-white">{value}</p>
      <p className="mt-0.5 text-sm text-mist-400">{label}</p>
    </div>
  );
}

export function ProgressDashboard() {
  const { data, error, loading, reload } = useApi<{ progress: Progress }>("/api/progress");
  const p = data?.progress;

  return (
    <div>
      <PageHeader title="Your progress" subtitle="Built only from answers you've actually practised." />
      {loading && !p ? (
        <div className="space-y-3"><div className="grid grid-cols-2 gap-3"><SkeletonCard className="h-24" /><SkeletonCard className="h-24" /></div><SkeletonCard className="h-56" /></div>
      ) : error || !p ? (
        <ErrorState message={error ?? "Couldn't load progress."} onRetry={reload} />
      ) : p.attemptsCount === 0 ? (
        <EmptyState
          title="Your progress starts with one answer"
          message="After your first answered question you'll see scores, trends and the areas worth focusing on."
          action={<ButtonLink href="/practice/new">Answer your first question</ButtonLink>}
        />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3">
            <Stat value={p.sessionsCount} label="Practice sessions" />
            <Stat value={p.questionsCompleted} label="Questions completed" />
            <Stat value={p.attemptsCount} label="Answers recorded" />
            <Stat value={p.streakDays ? `${p.streakDays}d` : "—"} label="Current streak" />
          </div>

          <section className="rounded-[var(--radius-card)] border border-navy-700 bg-navy-850 p-5" aria-labelledby="trend-h">
            <div className="mb-3 flex items-baseline justify-between">
              <h2 id="trend-h" className="font-display text-lg font-bold text-white">Score trend</h2>
              {p.averageOverall != null ? <span className="text-sm text-mist-400">Average {p.averageOverall}</span> : null}
            </div>
            {p.trend.length >= 2 ? (
              <TrendChart points={p.trend} />
            ) : (
              <p className="text-sm text-mist-400">Answer one more question to see your trend line.</p>
            )}
          </section>

          {p.averageScores ? (
            <section className="rounded-[var(--radius-card)] border border-navy-700 bg-navy-850 p-5" aria-labelledby="dims-h">
              <h2 id="dims-h" className="mb-4 font-display text-lg font-bold text-white">Average by skill</h2>
              <div className="space-y-4">
                {SCORE_DIMENSIONS.map((d) => (
                  <ScoreBar key={d.id} label={d.label} value={Math.round(p.averageScores![d.id])} />
                ))}
              </div>
            </section>
          ) : null}

          <section className="rounded-[var(--radius-card)] bg-lime-400 p-5 text-navy-900" aria-labelledby="areas-h">
            <h2 id="areas-h" className="font-display text-lg font-bold">Most common things to work on</h2>
            {p.improvementAreas.length ? (
              <ol className="mt-3 space-y-2">
                {p.improvementAreas.map((a, i) => (
                  <li key={a.id} className="flex items-center justify-between rounded-2xl bg-navy-900/10 px-4 py-3">
                    <span className="font-semibold">{i + 1}. {labelFor(FOCUS_AREAS, a.id)}</span>
                    <span className="text-sm opacity-70">flagged {a.count}×</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-2 text-sm opacity-80">No repeated issues yet — keep practising.</p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
