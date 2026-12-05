"use client";

import { FOCUS_AREAS, SCORE_DIMENSIONS, labelFor } from "@/config/options";
import type { Attempt } from "@/lib/types";
import { SpeakButton } from "./speak-button";
import { ScoreBar, ScoreRing, scoreWord } from "./ui/score";

export interface SpeechControls {
  play: (kind: "feedback" | "example") => void;
  isPlaying: (kind: "feedback" | "example") => boolean;
  isLoading: (kind: "feedback" | "example") => boolean;
}

function Section({ title, children, accent }: { title: string; children: React.ReactNode; accent?: string }) {
  return (
    <section className="rounded-[var(--radius-card)] border border-navy-700 bg-navy-850 p-5">
      <h3 className={`mb-3 font-display text-sm font-bold uppercase tracking-widest ${accent ?? "text-mist-400"}`}>{title}</h3>
      {children}
    </section>
  );
}

/** Full evaluation: scores (language vs answer quality), notes, mistakes and the improved answer. */
export function FeedbackView({
  attempt,
  previous,
  speech,
}: {
  attempt: Attempt;
  previous?: Attempt | null;
  speech?: SpeechControls;
}) {
  const ev = attempt.evaluation;
  if (!ev) return null;
  const prev = previous?.evaluation ?? null;
  const delta = prev ? ev.overall - prev.overall : null;

  return (
    <div className="space-y-4">
      {/* Score hero */}
      <section className="bg-grid relative overflow-hidden rounded-[2rem] border border-navy-700 bg-navy-850 p-6">
        <div className="flex items-center gap-5">
          <ScoreRing score={ev.overall} />
          <div className="flex-1">
            <p className="font-display text-2xl font-extrabold text-white">{scoreWord(ev.overall)}</p>
            {delta != null ? (
              <p className={`mt-1 text-sm font-semibold ${delta > 0 ? "text-lime-400" : delta < 0 ? "text-coral" : "text-mist-300"}`}>
                {delta > 0 ? `+${delta} vs attempt ${previous!.attemptNumber}` : delta < 0 ? `${delta} vs attempt ${previous!.attemptNumber}` : `Same as attempt ${previous!.attemptNumber}`}
              </p>
            ) : (
              <p className="mt-1 text-sm text-mist-400">Attempt {attempt.attemptNumber}</p>
            )}
            <div className="mt-3 grid grid-cols-2 gap-2 text-center">
              <div className="rounded-2xl bg-navy-800 px-2 py-2">
                <p className="font-display text-lg font-bold text-white">{ev.languageScore}</p>
                <p className="text-[11px] leading-tight text-mist-400">Language quality</p>
              </div>
              <div className="rounded-2xl bg-navy-800 px-2 py-2">
                <p className="font-display text-lg font-bold text-white">{ev.answerScore}</p>
                <p className="text-[11px] leading-tight text-mist-400">Answer quality</p>
              </div>
            </div>
          </div>
        </div>
        {speech ? (
          <div className="mt-4">
            <SpeakButton
              label="Hear feedback"
              playing={speech.isPlaying("feedback")}
              loading={speech.isLoading("feedback")}
              onClick={() => speech.play("feedback")}
            />
          </div>
        ) : null}
      </section>

      <Section title="Scores">
        <div className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-mist-500">How you said it</p>
          {SCORE_DIMENSIONS.filter((d) => d.group === "language").map((d) => (
            <ScoreBar key={d.id} label={d.label} value={ev.scores[d.id]} previous={prev?.scores[d.id]} />
          ))}
          <p className="pt-2 text-xs font-semibold uppercase tracking-wider text-mist-500">What you said</p>
          {SCORE_DIMENSIONS.filter((d) => d.group === "answer").map((d) => (
            <ScoreBar key={d.id} label={d.label} value={ev.scores[d.id]} previous={prev?.scores[d.id]} />
          ))}
        </div>
        <p className="mt-4 text-xs leading-relaxed text-mist-500">
          Scores are based on the transcript of your answer. They don&apos;t measure accent, voice or personality.
        </p>
      </Section>

      <div className="grid gap-4">
        {ev.strengths.length ? (
          <Section title="What went well" accent="text-lime-400">
            <ul className="space-y-2">
              {ev.strengths.map((s) => (
                <li key={s} className="flex gap-2 text-mist-100"><span className="text-lime-400" aria-hidden>✓</span>{s}</li>
              ))}
            </ul>
          </Section>
        ) : null}
        {ev.improvements.length ? (
          <Section title="What to improve" accent="text-sky">
            <ul className="space-y-2">
              {ev.improvements.map((s) => (
                <li key={s} className="flex gap-2 text-mist-100"><span className="text-sky" aria-hidden>→</span>{s}</li>
              ))}
            </ul>
          </Section>
        ) : null}
      </div>

      {ev.mistakes.length ? (
        <Section title="Specific corrections">
          <ul className="space-y-4">
            {ev.mistakes.map((m, i) => (
              <li key={i} className="rounded-2xl bg-navy-800 p-4">
                <p className="text-sm text-coral line-through decoration-coral/60">{m.original}</p>
                <p className="mt-1 font-semibold text-lime-300">{m.correction}</p>
                <p className="mt-2 text-sm text-mist-400">{m.explanation}</p>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      <section className="rounded-[2rem] bg-white p-6 text-navy-900">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="font-display text-sm font-bold uppercase tracking-widest text-navy-900/60">A stronger version of your answer</h3>
          {speech ? (
            <SpeakButton
              tone="light"
              label="Listen"
              playing={speech.isPlaying("example")}
              loading={speech.isLoading("example")}
              onClick={() => speech.play("example")}
            />
          ) : null}
        </div>
        <p className="whitespace-pre-line text-[17px] leading-relaxed">{ev.improvedAnswer}</p>
        <p className="mt-3 text-xs text-navy-900/50">Built from your own answer. Replace anything in [brackets] with your real details.</p>
      </section>

      <section className="rounded-[2rem] bg-lime-400 p-6 text-navy-900">
        <h3 className="font-display text-sm font-bold uppercase tracking-widest text-navy-900/60">Do this next time</h3>
        <p className="mt-2 font-display text-xl font-bold leading-snug">{ev.recommendation}</p>
        {ev.focusAreas.length ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {ev.focusAreas.map((f) => (
              <span key={f} className="rounded-full bg-navy-900/10 px-3 py-1 text-xs font-semibold">
                Focus: {labelFor(FOCUS_AREAS, f)}
              </span>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}

/** Transcript card with a filler-word highlighter (helps the "fillers" difficulty). */
// "like" only counts as a filler when used as a pause ("like, ..."), not as a verb.
const FILLERS = /\b(um+|uh+|hmm+|er+|ah+|basically|you know|like(?=,))\b/gi;

export function TranscriptCard({ attempt, title = "What we heard" }: { attempt: Attempt; title?: string }) {
  const parts = attempt.transcript.split(FILLERS);
  return (
    <section className="rounded-[var(--radius-card)] border border-navy-700 bg-navy-850 p-5">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-display text-sm font-bold uppercase tracking-widest text-mist-400">{title}</h3>
        <span className="text-xs text-mist-500">
          {Math.round(attempt.durationSec)}s{attempt.wordsPerMinute ? ` · ${attempt.wordsPerMinute} wpm` : ""}
        </span>
      </div>
      <p className="leading-relaxed text-mist-100">
        {parts.map((p, i) =>
          i % 2 === 1 ? (
            <mark key={i} className="rounded bg-warning/20 px-0.5 text-warning" title="Possible filler word">
              {p}
            </mark>
          ) : (
            <span key={i}>{p}</span>
          ),
        )}
      </p>
      {attempt.detectedLanguage && !attempt.detectedLanguage.startsWith("en") ? (
        <p className="mt-3 text-xs text-warning">Detected language: {attempt.detectedLanguage}. Interviews usually expect English answers.</p>
      ) : null}
    </section>
  );
}
