"use client";

import { SessionCard } from "@/components/session-card";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, ErrorState, SkeletonCard } from "@/components/ui/states";
import { useApi } from "@/hooks/use-api";
import { relativeDay } from "@/lib/format";
import type { SessionSummary } from "@/lib/types";

export function History() {
  const { data, error, loading, reload } = useApi<{ sessions: SessionSummary[] }>("/api/sessions");
  const sessions = data?.sessions ?? [];
  const groups = sessions.reduce<Record<string, SessionSummary[]>>((acc, s) => {
    (acc[relativeDay(s.createdAt)] ??= []).push(s);
    return acc;
  }, {});

  return (
    <div>
      <PageHeader title="Practice history" subtitle="Every answer, transcript and score — private to you." />
      {loading && !data ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <SkeletonCard key={i} className="h-24" />)}</div>
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : sessions.length === 0 ? (
        <EmptyState
          title="Nothing here yet"
          message="Finish a practice session and it will appear here with your transcripts and feedback."
          action={<ButtonLink href="/practice/new">Start practising</ButtonLink>}
        />
      ) : (
        <div className="space-y-6">
          {Object.entries(groups).map(([day, list]) => (
            <section key={day} aria-label={day}>
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-mist-500">{day}</h2>
              <div className="space-y-3">{list.map((s) => <SessionCard key={s.id} s={s} />)}</div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
