import "server-only";
import type { FocusAreaId, ScoreDimension } from "@/config/options";
import type { Progress, ProgressPoint, Scores } from "@/lib/types";
import { refs, iso } from "./store";

const DIMS: ScoreDimension[] = ["grammar", "fluency", "clarity", "structure", "relevance"];

function streak(days: string[]): number {
  if (!days.length) return 0;
  const set = new Set(days);
  const d = new Date();
  // The streak survives until the end of today even if today isn't practised yet.
  if (!set.has(d.toISOString().slice(0, 10))) d.setUTCDate(d.getUTCDate() - 1);
  let n = 0;
  while (set.has(d.toISOString().slice(0, 10))) {
    n++;
    d.setUTCDate(d.getUTCDate() - 1);
  }
  return n;
}

/** Progress is read from a single aggregate document — one read, no scans. */
export async function getProgress(uid: string): Promise<Progress> {
  const snap = await refs.stats(uid).get();
  const evaluated = (snap.get("evaluatedCount") as number | undefined) ?? 0;
  const sums = (snap.get("scoreSums") as Partial<Scores> | undefined) ?? {};
  const focus = (snap.get("focusCounts") as Record<string, number> | undefined) ?? {};
  const trend = (snap.get("trend") as ProgressPoint[] | undefined) ?? [];

  const averageScores = evaluated
    ? (Object.fromEntries(DIMS.map((k) => [k, Math.round(((sums[k] ?? 0) / evaluated) * 10) / 10])) as Scores)
    : null;
  const averageOverall = trend.length ? Math.round(trend.reduce((a, p) => a + p.overall, 0) / trend.length) : null;

  return {
    sessionsCount: (snap.get("sessionsCount") as number | undefined) ?? 0,
    questionsCompleted: (snap.get("questionsCompleted") as number | undefined) ?? 0,
    attemptsCount: (snap.get("attemptsCount") as number | undefined) ?? 0,
    averageScores,
    averageOverall,
    trend: trend.slice(-30),
    improvementAreas: Object.entries(focus)
      .filter(([, c]) => c > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([id, count]) => ({ id: id as FocusAreaId, count })),
    streakDays: streak((snap.get("practiceDays") as string[] | undefined) ?? []),
    lastPracticeAt: iso(snap.get("lastPracticeAt")),
  };
}
