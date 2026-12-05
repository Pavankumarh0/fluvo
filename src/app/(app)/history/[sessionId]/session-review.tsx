"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { FeedbackView, TranscriptCard } from "@/components/feedback-view";
import { Button, ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { scoreTone } from "@/components/ui/score";
import { ErrorState, LoadingScreen } from "@/components/ui/states";
import { INTERVIEW_TYPES, ROLES, labelFor } from "@/config/options";
import { useApi } from "@/hooks/use-api";
import { api, errorMessage } from "@/lib/api-client";
import { formatTime, relativeDay } from "@/lib/format";
import type { Attempt, SessionDetail } from "@/lib/types";

/** Loads the user's own recording through the authenticated API on demand. */
function RecordingPlayer({ attempt }: { attempt: Attempt }) {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  if (!attempt.hasAudio) return null;
  if (url) return <audio controls autoPlay src={url} className="w-full" aria-label={`Recording of attempt ${attempt.attemptNumber}`} />;
  return (
    <div>
      <Button
        variant="secondary"
        loading={loading}
        onClick={async () => {
          setLoading(true);
          setError(null);
          try {
            const blob = await api.blob(`/api/answers/${attempt.id}/audio?sessionId=${attempt.sessionId}`);
            setUrl(URL.createObjectURL(blob));
          } catch (err) {
            setError(errorMessage(err));
          } finally {
            setLoading(false);
          }
        }}
      >
        ▶ Play my recording
      </Button>
      {error ? <p className="mt-2 text-sm text-danger">{error}</p> : null}
    </div>
  );
}

export function SessionReview() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const { data, error, loading, reload } = useApi<{ session: SessionDetail }>(`/api/sessions/${sessionId}`);
  const [open, setOpen] = useState<string | null>(null);

  if (loading && !data) return <LoadingScreen label="Loading session" />;
  if (error || !data) return <div className="pt-16"><ErrorState message={error ?? "Session not found."} onRetry={reload} action={<ButtonLink href="/history" variant="secondary">History</ButtonLink>} /></div>;

  const s = data.session;
  const resumable = s.answeredCount < s.questionCount;

  return (
    <div>
      <PageHeader
        back="/history"
        title={labelFor(ROLES, s.role)}
        subtitle={`${labelFor(INTERVIEW_TYPES, s.interviewType)} · ${relativeDay(s.createdAt)}, ${formatTime(s.createdAt)}`}
        right={s.averageScore != null ? (
          <span className="rounded-full bg-navy-800 px-4 py-2 font-display font-extrabold ring-1 ring-navy-600" style={{ color: scoreTone(s.averageScore) }}>
            {s.averageScore}
          </span>
        ) : undefined}
      />
      {resumable ? <ButtonLink href={`/practice/${s.id}`} className="mb-6 w-full">Continue this session</ButtonLink> : null}

      <div className="space-y-4">
        {s.questions.map((q, i) => {
          const attempts = s.attempts.filter((a) => a.questionId === q.id).sort((a, b) => a.attemptNumber - b.attemptNumber);
          const evaluated = attempts.filter((a) => a.evaluation);
          const isOpen = open === q.id;
          return (
            <section key={q.id} className="rounded-[var(--radius-card)] border border-navy-700 bg-navy-850">
              <button
                type="button"
                className="flex w-full items-start gap-4 p-5 text-left"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : q.id)}
              >
                <span className="font-display text-sm font-bold text-mist-500">Q{i + 1}</span>
                <span className="flex-1">
                  <span className="block font-display font-semibold text-white">{q.text}</span>
                  <span className="mt-1 block text-sm text-mist-400">
                    {evaluated.length ? `${evaluated.length} ${evaluated.length === 1 ? "attempt" : "attempts"} · scores ${evaluated.map((a) => a.evaluation!.overall).join(" → ")}` : "Not answered"}
                  </span>
                </span>
                <span className="text-mist-500" aria-hidden>{isOpen ? "−" : "+"}</span>
              </button>
              {isOpen ? (
                <div className="space-y-6 border-t border-navy-700 p-5">
                  {attempts.length === 0 ? <p className="text-sm text-mist-400">You skipped this question.</p> : null}
                  {attempts.map((a, idx) => (
                    <div key={a.id} className="space-y-3">
                      <p className="text-xs font-semibold uppercase tracking-widest text-lime-400">Attempt {a.attemptNumber}</p>
                      <RecordingPlayer attempt={a} />
                      <TranscriptCard attempt={a} title="Transcript" />
                      {a.evaluation ? (
                        <FeedbackView attempt={a} previous={attempts.slice(0, idx).reverse().find((x) => x.evaluation) ?? null} />
                      ) : (
                        <p className="text-sm text-mist-400">This attempt wasn&apos;t evaluated.</p>
                      )}
                    </div>
                  ))}
                </div>
              ) : null}
            </section>
          );
        })}
      </div>
    </div>
  );
}
