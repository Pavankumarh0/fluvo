"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { InterviewerAvatar, InterviewerNameplate, type InterviewerMood } from "@/components/interviewer-avatar";
import { Button } from "@/components/ui/button";
import { InlineError, Spinner } from "@/components/ui/states";
import { INTERVIEWER, leadInFor, lineText, type LineId } from "@/config/interviewer";
import { RECORDING, type RoleId } from "@/config/options";
import { useInterviewerVoice, type VoiceRequest } from "@/hooks/use-interviewer-voice";
import { useRecorder, type Recording } from "@/hooks/use-recorder";
import { ClientApiError, api, errorMessage } from "@/lib/api-client";
import { formatDuration } from "@/lib/format";
import type { Attempt, SessionDetail } from "@/lib/types";

type Stage = "ready" | "speaking" | "listening" | "thinking" | "error" | "wrapping";

interface StageError {
  message: string;
  /** Re-send the same recording (network/server hiccup). */
  resend?: () => void;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Conversational interview: the interviewer asks each question aloud, the mic
 * opens when she finishes, the answer ends when the candidate pauses, and she
 * moves on. Scoring runs in the background; feedback is shown at the end.
 */
export function InterviewStage({
  session,
  sessionId,
  startIndex,
  onAttempt,
  onFinished,
  onSwitchToCoach,
}: {
  session: SessionDetail;
  sessionId: string;
  startIndex: number;
  onAttempt: (a: Attempt) => void;
  onFinished: () => void;
  onSwitchToCoach: () => void;
}) {
  const voice = useInterviewerVoice();
  const recorder = useRecorder();
  const [stage, setStage] = useState<Stage>("ready");
  const [index, setIndex] = useState(startIndex);
  const [caption, setCaption] = useState<{ who: "interviewer" | "you"; text: string } | null>(null);
  const [error, setError] = useState<StageError | null>(null);
  const [voiceDown, setVoiceDown] = useState(false);
  const [scored, setScored] = useState({ done: 0, total: 0 });
  const [answered, setAnswered] = useState<Set<string>>(
    () => new Set(session.attempts.filter((a) => a.status === "evaluated").map((a) => a.questionId)),
  );

  const cancelled = useRef(false);
  const evals = useRef<Promise<unknown>[]>([]);
  const questions = session.questions;
  const total = questions.length;
  const role: RoleId | null = session.role ?? null;

  const lineReq = (lineId: LineId): VoiceRequest => ({ kind: "line", sessionId, lineId });
  const questionReq = (i: number): VoiceRequest => ({ kind: "question", sessionId, questionId: questions[i].id });

  // Warm the first lines so the interview starts without a pause.
  // Runs on every (re)mount — React dev double-mounts, and Next keeps hidden
  // pages alive and re-shows them — so the flag must be reset here.
  useEffect(() => {
    cancelled.current = false;
    voice.prefetch(lineReq("intro"));
    if (questions[startIndex]) voice.prefetch(questionReq(startIndex));
    return () => {
      // Leaving (or hiding) mid-interview: stop the flow; resume from the start screen.
      cancelled.current = true;
      setStage("ready");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per mount
  }, []);

  /** Speak with captions; if the voice can't load, show the caption long enough to read. */
  async function speak(req: VoiceRequest, text: string) {
    setCaption({ who: "interviewer", text });
    try {
      await voice.say(req);
    } catch {
      setVoiceDown(true);
      await sleep(1200 + text.length * 45);
    }
  }

  async function ask(i: number, leadIn: LineId | null) {
    if (cancelled.current) return;
    setIndex(i);
    setError(null);
    setStage("speaking");
    if (leadIn) await speak(lineReq(leadIn), lineText(leadIn, role));
    if (cancelled.current) return;
    await speak(questionReq(i), questions[i].text);
    if (cancelled.current) return;
    // Prepare the next turn while the candidate answers.
    if (i + 1 < total) {
      voice.prefetch(lineReq(leadInFor(i + 1, total, false)));
      voice.prefetch(questionReq(i + 1));
    } else voice.prefetch(lineReq("outro"));
    listen(i, 0);
  }

  function listen(i: number, retries: number) {
    if (cancelled.current) return;
    setStage("listening");
    void recorder.start({
      autoStop: { silenceMs: 2200, minSpeechMs: 1500 },
      onDone: (res) => void handleAnswer(i, retries, res),
    });
  }

  async function reprompt(i: number, retries: number, line: LineId) {
    setStage("speaking");
    await speak(lineReq(line), lineText(line, role));
    listen(i, retries + 1);
  }

  async function handleAnswer(i: number, retries: number, res: { recording: Recording } | { error: string }) {
    if (cancelled.current) return;
    if ("error" in res) {
      if (retries < 1 && /hear anything|empty/i.test(res.error)) return reprompt(i, retries, "repeat");
      setError({ message: res.error });
      setStage("error");
      return;
    }
    await send(i, retries, res.recording);
  }

  async function send(i: number, retries: number, recording: Recording) {
    setStage("thinking");
    setError(null);
    setCaption(null);
    const form = new FormData();
    form.append("sessionId", sessionId);
    form.append("questionId", questions[i].id);
    form.append("audio", recording.wav, "answer.wav");
    try {
      const { attempt } = await api.upload<{ attempt: Attempt }>("/api/answers", form);
      if (cancelled.current) return;
      onAttempt(attempt);
      setCaption({ who: "you", text: attempt.transcript });
      setAnswered((s) => new Set(s).add(attempt.questionId));
      evals.current.push(score(attempt));
      setScored((s) => ({ ...s, total: s.total + 1 }));
      await sleep(700);
      if (i + 1 < total) await ask(i + 1, leadInFor(i + 1, total, false));
      else await wrapUp();
    } catch (err) {
      if (cancelled.current) return;
      const code = err instanceof ClientApiError ? err.code : "";
      if (retries < 1 && ["too_short", "silent", "empty_transcript"].includes(code)) return reprompt(i, retries, "repeat");
      if (retries < 1 && code === "too_few_words") return reprompt(i, retries, "elaborate");
      if (err instanceof ClientApiError && err.status === 422) {
        // Still unusable after a retry: move on like a real interviewer would.
        if (i + 1 < total) return ask(i + 1, leadInFor(i + 1, total, false));
        return wrapUp();
      }
      const canResend = !(err instanceof ClientApiError) || err.retryable || err.status === 0;
      setError({ message: errorMessage(err), resend: canResend ? () => void send(i, retries, recording) : undefined });
      setStage("error");
    }
  }

  async function score(a: Attempt) {
    for (let tryNo = 0; tryNo < 2; tryNo++) {
      try {
        const { attempt } = await api.send<{ attempt: Attempt }>(`/api/answers/${a.id}/evaluate`, "POST", { sessionId });
        onAttempt(attempt);
        setScored((s) => ({ ...s, done: s.done + 1 }));
        return;
      } catch {
        await sleep(1500);
      }
    }
    setScored((s) => ({ ...s, done: s.done + 1 }));
  }

  async function wrapUp() {
    if (cancelled.current) return;
    setStage("speaking");
    await speak(lineReq("outro"), lineText("outro", role));
    if (cancelled.current) return;
    setStage("wrapping");
    setCaption(null);
    await Promise.allSettled(evals.current);
    await api.send(`/api/sessions/${sessionId}/complete`, "POST").catch(() => {});
    if (!cancelled.current) onFinished();
  }

  function begin() {
    voice.unlock(); // inside the tap, so later playback is allowed
    void ask(index, "intro");
  }

  function repeatQuestion() {
    recorder.reset();
    void ask(index, null);
  }

  function skipQuestion() {
    recorder.reset();
    voice.stop();
    if (index + 1 < total) void ask(index + 1, leadInFor(index + 1, total, false));
    else void wrapUp();
  }

  const mood: InterviewerMood =
    stage === "speaking" ? "speaking" : stage === "listening" ? "listening" : stage === "thinking" || stage === "wrapping" ? "thinking" : "idle";
  const status =
    stage === "ready"
      ? "Ready when you are"
      : stage === "speaking"
        ? "Speaking…"
        : stage === "listening"
          ? recorder.state === "requesting"
            ? "Waiting for microphone access…"
            : recorder.speaking
              ? "Listening…"
              : "Your turn — answer out loud"
          : stage === "thinking"
            ? "Taking notes…"
            : stage === "wrapping"
              ? `Scoring your answers… ${Math.min(scored.done, scored.total)}/${scored.total}`
              : "Paused";
  const canFinishEarly = stage === "listening" && recorder.state === "recording" && recorder.elapsed >= RECORDING.minSeconds;

  return (
    <div className="flex min-h-[calc(100dvh-7rem)] flex-col pb-6">
      {/* Top bar */}
      <div className="mb-4 flex items-center gap-3">
        <Link href="/home" aria-label="End interview" className="flex h-10 w-10 items-center justify-center rounded-full bg-navy-800 text-white ring-1 ring-navy-600 hover:bg-navy-700">
          ✕
        </Link>
        <div className="flex flex-1 gap-1.5" aria-hidden>
          {questions.map((q, i) => (
            <span key={q.id} className={`h-1.5 flex-1 rounded-full ${i === index && stage !== "ready" ? "bg-white" : answered.has(q.id) ? "bg-lime-400" : "bg-navy-700"}`} />
          ))}
        </div>
        <span className="text-sm font-semibold text-mist-400">
          {Math.min(index + 1, total)}/{total}
        </span>
      </div>

      {/* Interviewer */}
      <div className="pt-4">
        <InterviewerAvatar mood={mood} voiceLevel={voice.level} micLevel={recorder.level} size={200} />
        <InterviewerNameplate status={status} />
      </div>

      {/* Captions / stage content */}
      <div className="mt-6 flex-1">
        {stage === "ready" ? (
          <div className="space-y-5 text-center animate-fade-up">
            <h1 className="font-display text-[1.7rem] font-extrabold leading-tight text-white text-balance">
              {startIndex > 0 ? "Pick up where you left off" : `${INTERVIEWER.name} is ready to interview you`}
            </h1>
            <ul className="mx-auto max-w-sm space-y-2 text-left text-sm text-mist-300">
              <li>🎧 She asks {total - startIndex} question{total - startIndex === 1 ? "" : "s"} out loud — headphones help.</li>
              <li>🎙️ When she finishes, just start talking. No buttons needed.</li>
              <li>⏸️ Pause for a couple of seconds when you&apos;re done and she&apos;ll move on.</li>
              <li>📊 You&apos;ll get scores and feedback at the end.</li>
            </ul>
            <Button size="lg" className="w-full" onClick={begin}>Start interview</Button>
            <button type="button" onClick={onSwitchToCoach} className="text-sm text-mist-400 hover:text-white">
              Prefer tap-to-record with feedback after each answer?
            </button>
          </div>
        ) : null}

        {stage !== "ready" && caption ? (
          <div
            key={caption.text}
            className={`rounded-[var(--radius-card)] p-5 animate-fade-up ${caption.who === "interviewer" ? "bg-white text-navy-900" : "border border-navy-700 bg-navy-850 text-mist-100"}`}
            aria-live="polite"
          >
            <p className="text-xs font-bold uppercase tracking-widest opacity-60">{caption.who === "interviewer" ? INTERVIEWER.name : "You said"}</p>
            <p className={caption.who === "interviewer" ? "mt-1.5 font-display text-xl font-bold leading-snug text-balance" : "mt-1.5 line-clamp-4 text-sm leading-relaxed"}>
              {caption.text}
            </p>
          </div>
        ) : null}

        {stage === "listening" && questions[index] ? (
          <div className="mt-4 space-y-4 text-center">
            <p className="text-sm text-mist-400">
              <span className="font-semibold text-mist-200">Hint: </span>
              {questions[index].tip}
            </p>
            {recorder.state === "recording" ? (
              <p className="font-display text-2xl font-bold tabular-nums text-white">
                {formatDuration(recorder.elapsed)}
                <span className="text-base text-mist-500"> / {formatDuration(RECORDING.maxSeconds)}</span>
              </p>
            ) : recorder.state === "processing" ? (
              <p className="flex items-center justify-center gap-2 text-mist-300"><Spinner size={16} /> Wrapping up your answer…</p>
            ) : null}
          </div>
        ) : null}

        {stage === "thinking" || stage === "wrapping" ? (
          <div className="iv-dots mt-4 flex justify-center gap-1.5" aria-hidden>
            <span className="h-2 w-2 rounded-full bg-lime-400" />
            <span className="h-2 w-2 rounded-full bg-lime-400" />
            <span className="h-2 w-2 rounded-full bg-lime-400" />
          </div>
        ) : null}

        {stage === "error" && error ? (
          <div className="mt-4 space-y-3">
            <InlineError message={error.message} />
            <div className="grid grid-cols-2 gap-3">
              {error.resend ? (
                <Button onClick={error.resend}>Send again</Button>
              ) : (
                <Button onClick={() => listen(index, 1)}>Answer again</Button>
              )}
              <Button variant="secondary" onClick={skipQuestion}>Skip question</Button>
            </div>
          </div>
        ) : null}

        {voiceDown && stage !== "ready" ? (
          <p className="mt-3 text-center text-xs text-warning" role="status">
            {INTERVIEWER.name}&apos;s voice couldn&apos;t load — read the question above and answer out loud.
          </p>
        ) : null}
      </div>

      {/* Controls */}
      {stage === "speaking" ? (
        <div className="mt-4 text-center">
          <button type="button" onClick={() => voice.stop()} className="text-sm text-mist-400 hover:text-white">Skip ▸</button>
        </div>
      ) : null}
      {stage === "listening" ? (
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={repeatQuestion}>Repeat question</Button>
          <Button onClick={recorder.stop} disabled={!canFinishEarly}>I&apos;m done</Button>
        </div>
      ) : null}
      {stage === "listening" ? (
        <div className="mt-3 text-center">
          <button type="button" onClick={skipQuestion} className="text-sm text-mist-500 hover:text-mist-300">Skip this question</button>
        </div>
      ) : null}
    </div>
  );
}
