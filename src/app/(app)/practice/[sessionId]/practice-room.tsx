"use client";

import Link from "next/link";
import { ShareScoreButton } from "@/components/share-score-button";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { FeedbackView, TranscriptCard } from "@/components/feedback-view";
import { SpeakButton } from "@/components/speak-button";
import { Button, ButtonLink } from "@/components/ui/button";
import { ScoreRing, scoreTone } from "@/components/ui/score";
import { ErrorState, InlineError, LoadingScreen, Spinner } from "@/components/ui/states";
import { LimitNotice, isLimitError } from "@/components/usage-limits";
import { RECORDING } from "@/config/options";
import { useApi } from "@/hooks/use-api";
import { useRecorder } from "@/hooks/use-recorder";
import { useSpeech } from "@/hooks/use-speech";
import { ClientApiError, api, errorMessage } from "@/lib/api-client";
import { formatDuration } from "@/lib/format";
import type { Attempt, SessionDetail } from "@/lib/types";
import { InterviewStage } from "./interview-stage";

type Phase = "answer" | "transcribing" | "evaluating" | "feedback" | "summary";

function latestEvaluated(attempts: Attempt[], questionId: string, before?: Attempt) {
  return attempts
    .filter((a) => a.questionId === questionId && a.status === "evaluated" && (!before || a.attemptNumber < before.attemptNumber))
    .sort((a, b) => b.attemptNumber - a.attemptNumber)[0];
}

function firstUnanswered(s: SessionDetail): number {
  const answered = new Set(s.attempts.filter((a) => a.status === "evaluated").map((a) => a.questionId));
  return s.questions.findIndex((q) => !answered.has(q.id));
}

export function PracticeRoom() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const { data, error, loading, reload } = useApi<{ session: SessionDetail }>(`/api/sessions/${sessionId}`);

  if (data) return <Room key={data.session.id} initial={data.session} sessionId={sessionId} />;
  if (error && !loading) {
    return (
      <div className="pt-16">
        <ErrorState message={error} onRetry={reload} action={<ButtonLink href="/home" variant="secondary">Home</ButtonLink>} />
      </div>
    );
  }
  return <LoadingScreen label="Opening your interview" />;
}

function Room({ initial, sessionId }: { initial: SessionDetail; sessionId: string }) {
  const router = useRouter();
  const [session, setSession] = useState<SessionDetail>(initial);
  // Resume at the first unanswered question; if all are answered, show the summary.
  const [index, setIndex] = useState(() => Math.max(0, firstUnanswered(initial)));
  const [phase, setPhase] = useState<Phase>(() => (firstUnanswered(initial) === -1 ? "summary" : "answer"));
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [viewAttemptId, setViewAttemptId] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<{ message: string; canResubmit: boolean; limit?: boolean } | null>(null);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [finishing, setFinishing] = useState(false);
  // Conversational interview by default; "coach" = tap-to-record with feedback after each answer.
  const [mode, setMode] = useState<"interview" | "coach">(() => (firstUnanswered(initial) === -1 ? "coach" : "interview"));
  const recorder = useRecorder();
  const speech = useSpeech();

  const question = session.questions[index];
  const questionAttempts = useMemo(
    () => (question ? session.attempts.filter((a) => a.questionId === question.id && a.status === "evaluated") : []),
    [session, question],
  );

  const upsertAttempt = (a: Attempt) =>
    setSession((s) => ({ ...s, attempts: [...s.attempts.filter((x) => x.id !== a.id), a] }));

  async function evaluate(a: Attempt) {
    setPhase("evaluating");
    setEvalError(null);
    try {
      const { attempt: evaluated } = await api.send<{ attempt: Attempt }>(`/api/answers/${a.id}/evaluate`, "POST", { sessionId });
      setAttempt(evaluated);
      setViewAttemptId(evaluated.id);
      upsertAttempt(evaluated);
      setPhase("feedback");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setEvalError(errorMessage(err));
    }
  }

  async function submit() {
    if (!recorder.recording || !question) return;
    speech.stop();
    setPhase("transcribing");
    setSubmitError(null);
    const form = new FormData();
    form.append("sessionId", sessionId);
    form.append("questionId", question.id);
    form.append("audio", recorder.recording.wav, "answer.wav");
    try {
      const { attempt: transcribed } = await api.upload<{ attempt: Attempt }>("/api/answers", form);
      setAttempt(transcribed);
      upsertAttempt(transcribed);
      await evaluate(transcribed);
    } catch (err) {
      const canResubmit = err instanceof ClientApiError ? err.retryable || err.status === 0 : true;
      setSubmitError({ message: errorMessage(err), canResubmit, limit: isLimitError(err) });
      setPhase("answer");
    }
  }

  function retryQuestion() {
    recorder.reset();
    setAttempt(null);
    setSubmitError(null);
    setEvalError(null);
    setPhase("answer");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goTo(i: number) {
    setMode("coach");
    speech.stop();
    recorder.reset();
    setAttempt(null);
    setSubmitError(null);
    setEvalError(null);
    setIndex(i);
    const q = session.questions[i];
    const done = session.attempts.some((a) => a.questionId === q.id && a.status === "evaluated");
    if (done) {
      const latest = latestEvaluated(session.attempts, q.id)!;
      setAttempt(latest);
      setViewAttemptId(latest.id);
      setPhase("feedback");
    } else setPhase("answer");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function finish() {
    setFinishing(true);
    try {
      await api.send(`/api/sessions/${sessionId}/complete`, "POST");
    } catch {
      /* completion is cosmetic; the summary still works */
    }
    setFinishing(false);
    speech.stop();
    setPhase("summary");
  }

  /* ------------------------ Interview mode ------------------------ */
  if (mode === "interview" && phase !== "summary") {
    return (
      <InterviewStage
        session={session}
        sessionId={sessionId}
        startIndex={index}
        onAttempt={upsertAttempt}
        onFinished={() => {
          // Her follow-up questions were added during the call: reload so the summary includes them.
          void api
            .get<{ session: SessionDetail }>(`/api/sessions/${sessionId}`)
            .then((r) => setSession(r.session))
            .catch(() => {})
            .finally(() => setPhase("summary"));
        }}
        onSwitchToCoach={() => setMode("coach")}
      />
    );
  }

  /* ---------------------------- Summary ---------------------------- */
  if (phase === "summary") {
    const best = session.questions.map((q) => {
      const scores = session.attempts.filter((a) => a.questionId === q.id && a.evaluation).map((a) => a.evaluation!.overall);
      return { q, best: scores.length ? Math.max(...scores) : null, tries: scores.length };
    });
    const answered = best.filter((b) => b.best != null);
    const avg = answered.length ? Math.round(answered.reduce((s, b) => s + b.best!, 0) / answered.length) : null;
    return (
      <div className="space-y-6 pt-4 animate-fade-up">
        <div className="text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-lime-400">Session complete</p>
          <h1 className="mt-2 font-display text-[2rem] font-extrabold leading-tight text-white">Nice work. That&apos;s real practice.</h1>
        </div>
        <div className="flex justify-center">{avg != null ? <ScoreRing score={avg} size={150} label="Average" /> : null}</div>
        <ul className="space-y-3">
          {best.map(({ q, best: b, tries }, i) => (
            <li key={q.id}>
              <button
                type="button"
                onClick={() => goTo(i)}
                className="flex w-full items-center gap-4 rounded-3xl border border-navy-700 bg-navy-850 p-4 text-left hover:border-navy-500"
              >
                <span className="font-display text-xl font-extrabold" style={{ color: b != null ? scoreTone(b) : undefined }}>{b ?? "—"}</span>
                <span className="flex-1 text-sm text-mist-100">{q.text}</span>
                <span className="text-xs text-mist-500">{tries ? `${tries} ${tries === 1 ? "try" : "tries"}` : "skipped"}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="grid gap-3">
          {avg != null ? <ShareScoreButton sessionId={sessionId} score={avg} /> : null}
          <ButtonLink href="/practice/new" size="lg">Practise again</ButtonLink>
          <ButtonLink href={`/history/${sessionId}`} variant="secondary" size="lg">Review full session</ButtonLink>
          <Button variant="ghost" onClick={() => router.push("/home")}>Back to home</Button>
        </div>
      </div>
    );
  }

  if (!question) return null;
  const isLast = index === session.questions.length - 1;
  const viewed = questionAttempts.find((a) => a.id === viewAttemptId) ?? attempt;
  const previous = viewed ? latestEvaluated(session.attempts, question.id, viewed) : null;
  const qKey = { kind: "question" as const, sessionId, questionId: question.id };
  const tooShort = recorder.state === "recording" && recorder.elapsed < RECORDING.minSeconds;

  return (
    <div className="pb-6">
      {/* Top bar */}
      <div className="mb-6 flex items-center gap-3">
        <Link href="/home" aria-label="Save and exit" className="flex h-10 w-10 items-center justify-center rounded-full bg-navy-800 text-white ring-1 ring-navy-600 hover:bg-navy-700">
          ✕
        </Link>
        <nav aria-label="Questions" className="flex flex-1 gap-1.5">
          {session.questions.map((q, i) => {
            const done = session.attempts.some((a) => a.questionId === q.id && a.status === "evaluated");
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => phase === "answer" || phase === "feedback" ? goTo(i) : undefined}
                aria-label={`Question ${i + 1}${done ? ", answered" : ""}`}
                aria-current={i === index ? "step" : undefined}
                className={`h-1.5 flex-1 rounded-full transition ${i === index ? "bg-white" : done ? "bg-lime-400" : "bg-navy-700"}`}
              />
            );
          })}
        </nav>
        <span className="text-sm font-semibold text-mist-400">{index + 1}/{session.questions.length}</span>
      </div>

      {/* Question */}
      <section className="relative overflow-hidden rounded-[2rem] bg-white p-6 text-navy-900 animate-fade-up" key={question.id}>
        <p className="text-xs font-bold uppercase tracking-widest text-navy-900/50">Question {index + 1}</p>
        <h1 className="mt-2 font-display text-[1.7rem] font-extrabold leading-[1.15] text-balance">{question.text}</h1>
        <p className="mt-3 text-sm leading-snug text-navy-900/70">
          <span className="font-semibold text-navy-900">Tip: </span>
          {question.tip}
        </p>
        <div className="mt-4">
          <SpeakButton
            tone="light"
            label="Hear question"
            playing={speech.playingKey === speech.keyFor(qKey)}
            loading={speech.loadingKey === speech.keyFor(qKey)}
            onClick={() => void speech.toggle(qKey)}
          />
        </div>
      </section>
      {speech.error ? <p className="mt-2 text-sm text-warning" role="status">{speech.error}</p> : null}

      {/* Answer: record / review */}
      {phase === "answer" ? (
        <section aria-label="Record your answer" className="mt-8">
          {recorder.state === "ready" && recorder.recording ? (
            <div className="space-y-4 animate-fade-up">
              <div className="rounded-[var(--radius-card)] border border-navy-700 bg-navy-850 p-5">
                <div className="mb-3 flex items-center justify-between">
                  <p className="font-display font-semibold text-white">Your answer</p>
                  <span className="text-sm text-mist-400">{formatDuration(recorder.recording.durationSec)}</span>
                </div>
                <audio controls src={recorder.recording.url} className="w-full" aria-label="Play back your answer" />
                <p className="mt-3 text-xs text-mist-500">Listen back before submitting. Happy with it?</p>
              </div>
              {submitError?.limit ? <LimitNotice message={submitError.message} /> : <InlineError message={submitError?.message ?? null} />}
              <div className={`grid gap-3 ${submitError && !submitError.canResubmit ? "grid-cols-1" : "grid-cols-2"}`}>
                <Button variant="secondary" size="lg" onClick={retryQuestion}>Record again</Button>
                {submitError && !submitError.canResubmit ? null : (
                  <Button size="lg" onClick={submit}>{submitError ? "Try again" : "Submit"}</Button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center text-center">
              <div className="relative flex h-44 w-44 items-center justify-center">
                {recorder.state === "recording" ? (
                  <>
                    <span className="absolute inset-0 rounded-full bg-lime-400/25 animate-pulse-ring" aria-hidden />
                    <span
                      className="absolute inset-3 rounded-full bg-lime-400/20 transition-transform duration-75"
                      style={{ transform: `scale(${1 + recorder.level * 0.35})` }}
                      aria-hidden
                    />
                  </>
                ) : null}
                <button
                  type="button"
                  onClick={recorder.state === "recording" ? (tooShort ? undefined : recorder.stop) : () => void recorder.start()}
                  disabled={recorder.state === "requesting" || recorder.state === "processing"}
                  aria-label={recorder.state === "recording" ? "Stop recording" : "Start recording your answer"}
                  className={`relative flex h-32 w-32 items-center justify-center rounded-full transition-all duration-300 disabled:opacity-60 ${
                    recorder.state === "recording" ? "bg-white text-navy-900" : "bg-lime-400 text-navy-900 hover:scale-105 shadow-[0_20px_50px_-15px_rgb(199_255_38/0.7)]"
                  }`}
                >
                  {recorder.state === "requesting" || recorder.state === "processing" ? (
                    <Spinner size={36} />
                  ) : recorder.state === "recording" ? (
                    <span className="h-10 w-10 rounded-xl bg-navy-900" aria-hidden />
                  ) : (
                    <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                      <rect x="9" y="2.5" width="6" height="12" rx="3" fill="currentColor" />
                      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21.5" />
                    </svg>
                  )}
                </button>
              </div>
              <div aria-live="polite" className="mt-4 min-h-16">
                {recorder.state === "recording" ? (
                  <>
                    <p className="font-display text-3xl font-bold tabular-nums text-white">
                      {formatDuration(recorder.elapsed)}
                      <span className="text-lg text-mist-500"> / {formatDuration(RECORDING.maxSeconds)}</span>
                    </p>
                    <p className="mt-1 text-sm text-mist-400">
                      {tooShort ? "Recording… keep going" : recorder.elapsed > RECORDING.maxSeconds - 15 ? "Wrap up — almost at the limit" : "Tap to stop when you're done"}
                    </p>
                  </>
                ) : recorder.state === "processing" ? (
                  <p className="text-mist-300">Preparing your recording…</p>
                ) : recorder.state === "requesting" ? (
                  <p className="text-mist-300">Allow microphone access to start</p>
                ) : (
                  <>
                    <p className="font-display text-lg font-semibold text-white">Tap to answer out loud</p>
                    <p className="mt-1 text-sm text-mist-400">Aim for 45–90 seconds. You can listen back before sending.</p>
                  </>
                )}
              </div>
              {recorder.error ? <div className="mt-2 w-full"><InlineError message={recorder.error} /></div> : null}
              {submitError && !recorder.recording ? (
                <div className="mt-2 w-full">{submitError.limit ? <LimitNotice message={submitError.message} /> : <InlineError message={submitError.message} />}</div>
              ) : null}
              {questionAttempts.length ? (
                <button type="button" onClick={() => goTo(index)} className="mt-4 text-sm font-semibold text-lime-400 hover:underline">
                  View previous feedback
                </button>
              ) : null}
            </div>
          )}
        </section>
      ) : null}

      {/* Processing */}
      {phase === "transcribing" || phase === "evaluating" ? (
        <section className="mt-8 space-y-4" aria-live="polite">
          <ol className="space-y-3 rounded-[var(--radius-card)] border border-navy-700 bg-navy-850 p-5">
            {[
              { label: "Uploading your answer", done: phase !== "transcribing" },
              { label: "Turning speech into text", done: phase === "evaluating" },
              { label: "Coaching feedback", done: false, active: phase === "evaluating" && !evalError },
            ].map((s, i) => (
              <li key={s.label} className="flex items-center gap-3">
                <span className={`flex h-7 w-7 items-center justify-center rounded-full text-sm ${s.done ? "bg-lime-400 text-navy-900" : "bg-navy-700 text-mist-300"}`}>
                  {s.done ? "✓" : (phase === "transcribing" && i < 2) || s.active ? <Spinner size={14} /> : i + 1}
                </span>
                <span className={s.done ? "text-white" : "text-mist-300"}>{s.label}</span>
              </li>
            ))}
          </ol>
          {attempt && phase === "evaluating" ? <TranscriptCard attempt={attempt} /> : null}
          {evalError ? (
            <ErrorState
              title="Feedback didn't come through"
              message={evalError}
              onRetry={() => attempt && void evaluate(attempt)}
              action={<Button variant="secondary" onClick={retryQuestion}>Record again</Button>}
            />
          ) : null}
        </section>
      ) : null}

      {/* Feedback */}
      {phase === "feedback" && viewed?.evaluation ? (
        <section className="mt-8 space-y-4 animate-fade-up" aria-label="Feedback">
          {questionAttempts.length > 1 ? (
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-mist-400">Compare attempts</p>
              <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Attempts">
                {[...questionAttempts].sort((a, b) => a.attemptNumber - b.attemptNumber).map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    role="tab"
                    aria-selected={a.id === viewed.id}
                    onClick={() => setViewAttemptId(a.id)}
                    className={`shrink-0 rounded-2xl px-4 py-2 text-left transition ${a.id === viewed.id ? "bg-white text-navy-900" : "bg-navy-800 text-mist-100 ring-1 ring-navy-600"}`}
                  >
                    <span className="block text-[11px] font-semibold uppercase opacity-70">Try {a.attemptNumber}</span>
                    <span className="font-display text-lg font-extrabold">{a.evaluation?.overall}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          <TranscriptCard attempt={viewed} />
          <FeedbackView
            attempt={viewed}
            previous={previous}
            speech={{
              play: (kind) => void speech.toggle({ kind, sessionId, attemptId: viewed.id }),
              isPlaying: (kind) => speech.playingKey === speech.keyFor({ kind, sessionId, attemptId: viewed.id }),
              isLoading: (kind) => speech.loadingKey === speech.keyFor({ kind, sessionId, attemptId: viewed.id }),
            }}
          />
          <div className="sticky bottom-4 z-10 grid grid-cols-2 gap-3 pt-2">
            <Button variant="secondary" size="lg" onClick={retryQuestion}>Try again</Button>
            {isLast ? (
              <Button size="lg" onClick={finish} loading={finishing}>Finish</Button>
            ) : (
              <Button size="lg" onClick={() => goTo(index + 1)}>Next question →</Button>
            )}
          </div>
        </section>
      ) : null}

      {phase === "answer" && !isLast ? (
        <div className="mt-10 text-center">
          <button type="button" onClick={() => goTo(index + 1)} className="text-sm text-mist-500 hover:text-mist-300">
            Skip this question
          </button>
        </div>
      ) : null}
      {phase === "answer" && isLast && session.attempts.some((a) => a.status === "evaluated") ? (
        <div className="mt-10 text-center">
          <button type="button" onClick={finish} className="text-sm text-mist-500 hover:text-mist-300">
            Skip and finish session
          </button>
        </div>
      ) : null}
    </div>
  );
}
