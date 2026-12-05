"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { InterviewerAvatar, type InterviewerMood } from "@/components/interviewer-avatar";
import { Button } from "@/components/ui/button";
import { InlineError, Spinner } from "@/components/ui/states";
import { INTERVIEWER, LINE_IDS, leadInFor, lineText, type LineId } from "@/config/interviewer";
import { labelFor, ROLES, type RoleId } from "@/config/options";
import { useCallAudio, type BargeMode, type FinishedAnswer } from "@/hooks/use-call-audio";
import { useInterviewerVoice, type VoiceRequest } from "@/hooks/use-interviewer-voice";
import { ClientApiError, api } from "@/lib/api-client";
import { formatDuration } from "@/lib/format";
import type { Attempt, SessionDetail } from "@/lib/types";

type Stage = "precall" | "connecting" | "her" | "you" | "wrapping" | "error";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Phone-call style interview. The mic stays open for the whole call; the
 * interviewer speaks, the candidate answers, she reacts the moment they pause
 * and asks the next question — no buttons between turns. Candidates can talk
 * over her (barge-in) to carry on an answer or start early. Answers upload and
 * get scored in the background; feedback comes after the call.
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
  const router = useRouter();
  const voice = useInterviewerVoice();
  const mic = useCallAudio();
  const [stage, setStage] = useState<Stage>("precall");
  const [index, setIndex] = useState(startIndex);
  const [caption, setCaption] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [voiceDown, setVoiceDown] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);
  const [scored, setScored] = useState({ done: 0, total: 0 });
  const [lost, setLost] = useState(0);
  const [answered, setAnswered] = useState<Set<string>>(
    () => new Set(session.attempts.filter((a) => a.status === "evaluated").map((a) => a.questionId)),
  );

  const questions = session.questions;
  const total = questions.length;
  const role: RoleId | null = session.role ?? null;

  /** Mounted (false after unmount/hide). */
  const alive = useRef(true);
  /** The call is over (ended by the user or finished) — stop every turn-taking flow. */
  const ended = useRef(false);
  const live = () => alive.current && !ended.current;
  const interrupted = useRef(false);
  const current = useRef({ i: startIndex, elaborated: false, interruptions: 0, answering: false });
  const pending = useRef<Promise<unknown>[]>([]);
  const callStart = useRef(0);

  const lineReq = (lineId: LineId): VoiceRequest => ({ kind: "line", sessionId, lineId });
  const questionReq = (i: number): VoiceRequest => ({ kind: "question", sessionId, questionId: questions[i].id });

  useEffect(() => {
    alive.current = true;
    ended.current = false;
    voice.prefetch(lineReq("intro"));
    if (questions[startIndex]) voice.prefetch(questionReq(startIndex));
    return () => {
      alive.current = false;
      voice.stop();
      mic.close();
      setStage((s) => (s === "wrapping" ? s : "precall"));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per mount
  }, []);

  // Call timer.
  useEffect(() => {
    if (stage === "precall" || stage === "error") return;
    const id = setInterval(() => setCallSeconds(Math.floor((Date.now() - callStart.current) / 1000)), 500);
    return () => clearInterval(id);
  }, [stage]);

  /* ----------------------------- her turn ----------------------------- */

  /** She speaks; resolves "interrupted" if the candidate talked over her. */
  async function her(req: VoiceRequest, text: string, barge: BargeMode): Promise<"done" | "interrupted"> {
    mic.herTurn();
    // Echo guard: if she keeps getting "interrupted", stop listening for barge-in this turn.
    mic.setBargeIn(current.current.interruptions < 3 ? barge : "none");
    interrupted.current = false;
    if (!live()) return "done";
    setStage("her");
    setCaption(text);
    try {
      await voice.say(req);
    } catch {
      setVoiceDown(true);
      await sleep(900 + text.length * 40);
    }
    return interrupted.current ? "interrupted" : "done";
  }

  function giveFloor({ fresh }: { fresh: boolean }) {
    if (!live()) return;
    current.current.answering = true;
    if (fresh) mic.startAnswer();
    else mic.resumeAnswer();
    setStage("you");
  }

  async function ask(i: number, { intro = false } = {}) {
    if (!live()) return;
    setIndex(i);
    current.current = { i, elaborated: false, interruptions: 0, answering: false };
    if (intro) await her(lineReq("intro"), lineText("intro", role), "none");
    if (!live()) return;
    await her(questionReq(i), questions[i].text, "interrupt"); // talking over the question = starting the answer early
    if (!live()) return;
    // Warm the next turn while they answer.
    if (i + 1 < total) voice.prefetch(questionReq(i + 1));
    giveFloor({ fresh: true });
  }

  /* --------------------------- turn events --------------------------- */

  mic.setEvents({
    onBargeIn: () => {
      if (!voice.speaking) return;
      interrupted.current = true;
      current.current.interruptions += 1;
      voice.stop();
    },
    onLongSilence: () => void nudge(),
    onEndOfTurn: (speechMs) => void endOfTurn(speechMs),
  });

  async function nudge() {
    if (!live() || !current.current.answering) return;
    await her(lineReq("nudge"), lineText("nudge", role), "continue");
    giveFloor({ fresh: false });
  }

  async function endOfTurn(speechMs: number, { forced = false } = {}) {
    const turn = current.current;
    if (!live() || !turn.answering) return;
    turn.answering = false;

    // Very short answer: ask for more and keep the same recording going.
    if (!forced && speechMs < 4000 && !turn.elaborated) {
      turn.elaborated = true;
      await her(lineReq("elaborate"), lineText("elaborate", role), "continue");
      return giveFloor({ fresh: false });
    }

    const isLast = turn.i === total - 1;
    const reaction: LineId = isLast ? "outro" : leadInFor(turn.i + 1, total, false);
    const outcome = await her(lineReq(reaction), lineText(reaction, role), "continue");
    if (!live()) return;
    if (outcome === "interrupted") return giveFloor({ fresh: false }); // they weren't done

    // Encode + upload in the background — the next question must not wait on it.
    const i = turn.i;
    const finishing = mic.finishAnswer().then((answer) => answer && submit(i, answer));
    if (isLast) {
      await finishing;
      void wrapUp();
    } else void ask(i + 1);
  }

  /* ------------------------ background pipeline ------------------------ */

  function submit(i: number, answer: FinishedAnswer) {
    const questionId = questions[i].id;
    setScored((s) => ({ ...s, total: s.total + 1 }));
    const job = (async () => {
      if (answer.peak < 0.01) {
        setLost((n) => n + 1);
        return;
      }
      let attempt: Attempt | null = null;
      for (let n = 0; n < 3 && !attempt; n++) {
        const form = new FormData();
        form.append("sessionId", sessionId);
        form.append("questionId", questionId);
        form.append("audio", answer.wav, "answer.wav");
        try {
          attempt = (await api.upload<{ attempt: Attempt }>("/api/answers", form)).attempt;
        } catch (err) {
          const retryable = !(err instanceof ClientApiError) || err.retryable || err.status === 0;
          if (!retryable) break;
          await sleep(1500 * (n + 1));
        }
      }
      if (!attempt) {
        setLost((n) => n + 1);
        return;
      }
      onAttempt(attempt);
      setAnswered((s) => new Set(s).add(questionId));
      for (let n = 0; n < 2; n++) {
        try {
          const { attempt: evaluated } = await api.send<{ attempt: Attempt }>(`/api/answers/${attempt.id}/evaluate`, "POST", { sessionId });
          onAttempt(evaluated);
          break;
        } catch {
          await sleep(1500);
        }
      }
    })().finally(() => setScored((s) => ({ ...s, done: s.done + 1 })));
    pending.current.push(job);
  }

  async function wrapUp() {
    ended.current = true;
    mic.close();
    voice.stop();
    setStage("wrapping");
    setCaption(null);
    await Promise.allSettled(pending.current);
    await api.send(`/api/sessions/${sessionId}/complete`, "POST").catch(() => {});
    if (alive.current) onFinished();
  }

  /* ----------------------------- controls ----------------------------- */

  async function startCall() {
    voice.unlock(); // must run inside the tap
    ended.current = false;
    setStage("connecting");
    setError(null);
    for (const id of LINE_IDS) voice.prefetch(lineReq(id));
    questions.forEach((_, i) => i >= startIndex && voice.prefetch(questionReq(i)));
    try {
      await mic.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "We couldn't start your microphone.");
      setStage("error");
      return;
    }
    callStart.current = Date.now();
    setCallSeconds(0);
    await sleep(400);
    void ask(index, { intro: true });
  }

  function endCall() {
    ended.current = true;
    voice.stop();
    mic.discardAnswer();
    if (pending.current.length) void wrapUp();
    else {
      mic.close();
      router.push("/home");
    }
  }

  function repeatQuestion() {
    mic.discardAnswer();
    current.current.answering = false;
    void ask(index);
  }

  function doneTalking() {
    void endOfTurn(Number.MAX_SAFE_INTEGER, { forced: true });
  }

  /* ------------------------------- view ------------------------------- */

  const mood: InterviewerMood = stage === "her" ? "speaking" : stage === "you" ? "listening" : stage === "wrapping" || stage === "connecting" ? "thinking" : "idle";
  const roleLabel = role ? labelFor(ROLES, role) : "Interview";
  const remaining = total - startIndex;

  if (stage === "precall" || stage === "error") {
    return (
      <div className="flex min-h-[calc(100dvh-7rem)] flex-col items-center pb-6 pt-6 text-center animate-fade-up">
        <InterviewerAvatar mood="idle" size={190} />
        <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-lime-400">{roleLabel} interview call</p>
        <h1 className="mt-2 font-display text-[1.8rem] font-extrabold leading-tight text-white">
          {startIndex > 0 ? `Continue your call with ${INTERVIEWER.name}` : `Call with ${INTERVIEWER.name}`}
        </h1>
        <p className="mt-1 text-mist-400">
          {INTERVIEWER.title} · {remaining} question{remaining === 1 ? "" : "s"} · about {Math.max(2, remaining * 2)} min
        </p>
        <ul className="mt-6 w-full max-w-sm space-y-2.5 rounded-[var(--radius-card)] border border-navy-700 bg-navy-850 p-5 text-left text-sm text-mist-200">
          <li>📞 It works like a phone call: she talks, you answer, no buttons.</li>
          <li>⏸️ When you pause, she&apos;ll respond. Keep talking if you&apos;re not done.</li>
          <li>🎧 Headphones give the smoothest call.</li>
          <li>📊 Scores and feedback arrive right after the call.</li>
        </ul>
        {error ? <div className="mt-4 w-full max-w-sm"><InlineError message={error} /></div> : null}
        <div className="mt-auto w-full max-w-sm pt-8">
          <button
            type="button"
            onClick={() => void startCall()}
            className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#22C55E] text-white shadow-[0_18px_40px_-12px_rgb(34_197_94/0.8)] transition hover:scale-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-lime-400"
            aria-label={error ? "Try the call again" : "Start call"}
          >
            <PhoneIcon />
          </button>
          <p className="mt-3 font-semibold text-white">{error ? "Try again" : "Start call"}</p>
          <button type="button" onClick={onSwitchToCoach} className="mt-6 text-sm text-mist-400 hover:text-white">
            Prefer tap-to-record with feedback after each answer?
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100dvh-7rem)] flex-col pb-4">
      {/* Call header */}
      <header className="flex items-center justify-between pt-1 text-sm">
        <span className="flex items-center gap-2 font-semibold text-white">
          <span className="h-2 w-2 rounded-full bg-[#22C55E] animate-pulse" aria-hidden />
          <span className="tabular-nums" aria-label={`Call time ${formatDuration(callSeconds)}`}>{formatDuration(callSeconds)}</span>
        </span>
        <span className="text-mist-400">
          Question {Math.min(index + 1, total)} of {total}
        </span>
      </header>
      <div className="mt-3 flex gap-1.5" aria-hidden>
        {questions.map((q, i) => (
          <span key={q.id} className={`h-1 flex-1 rounded-full ${answered.has(q.id) ? "bg-lime-400" : i === index ? "bg-white" : "bg-navy-700"}`} />
        ))}
      </div>

      {/* Interviewer */}
      <div className="mt-8">
        <InterviewerAvatar mood={mood} voiceLevel={voice.level} micLevel={mic.level} size={210} />
        <div className="mt-4 text-center">
          <p className="font-display text-xl font-bold text-white">{INTERVIEWER.name}</p>
          <p className="mt-0.5 text-sm font-semibold text-lime-400" aria-live="polite">
            {stage === "connecting"
              ? "Connecting…"
              : stage === "her"
                ? "Speaking…"
                : stage === "you"
                  ? mic.muted
                    ? "You're muted — she's waiting"
                    : mic.voiced
                      ? "Listening…"
                      : "Your turn"
                  : `Scoring your answers… ${Math.min(scored.done, scored.total)}/${scored.total}`}
          </p>
        </div>
      </div>

      {/* Caption / your-turn panel */}
      <div className="mt-6 flex-1">
        {stage === "her" && caption ? (
          <p key={caption} className="mx-auto max-w-sm text-center font-display text-[1.35rem] font-semibold leading-snug text-white text-balance animate-fade-up" aria-live="polite">
            {caption}
          </p>
        ) : null}
        {stage === "you" ? (
          <div className="mx-auto max-w-sm text-center">
            <p className="text-sm text-mist-400 text-balance">{questions[index]?.text}</p>
            <Waveform level={mic.level} active={!mic.muted} />
            <p className="font-display text-lg font-bold tabular-nums text-mist-200">{formatDuration(mic.answerElapsed)}</p>
            <details className="mt-3 text-sm text-mist-400">
              <summary className="cursor-pointer select-none text-mist-300">Need a hint?</summary>
              <p className="mt-1">{questions[index]?.tip}</p>
            </details>
          </div>
        ) : null}
        {stage === "wrapping" || stage === "connecting" ? (
          <div className="flex justify-center pt-2"><Spinner size={22} /></div>
        ) : null}
        {lost > 0 && stage === "wrapping" ? (
          <p className="mt-3 text-center text-xs text-warning">{lost} answer{lost === 1 ? "" : "s"} couldn&apos;t be processed and won&apos;t be scored.</p>
        ) : null}
        {voiceDown ? (
          <p className="mt-3 text-center text-xs text-warning" role="status">
            {INTERVIEWER.name}&apos;s voice couldn&apos;t load — follow the captions and answer out loud.
          </p>
        ) : null}
      </div>

      {/* Call controls */}
      {stage !== "wrapping" ? (
        <div className="mt-4">
          <div className="flex items-center justify-center gap-7">
            <RoundButton label={mic.muted ? "Unmute" : "Mute"} onClick={() => mic.setMuted(!mic.muted)} active={mic.muted}>
              <MicIcon off={mic.muted} />
            </RoundButton>
            <button
              type="button"
              onClick={endCall}
              aria-label="End call"
              className="flex h-16 w-16 items-center justify-center rounded-full bg-[#EF4444] text-white shadow-[0_14px_34px_-12px_rgb(239_68_68/0.85)] transition hover:scale-105"
            >
              <span className="rotate-[135deg]"><PhoneIcon /></span>
            </button>
            <RoundButton label="Done" onClick={doneTalking} disabled={stage !== "you"}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            </RoundButton>
          </div>
          <div className="mt-3 flex justify-center gap-8 text-xs text-mist-400">
            <span className="w-14 text-center">{mic.muted ? "Unmute" : "Mute"}</span>
            <span className="w-16 text-center">End</span>
            <span className="w-14 text-center">I&apos;m done</span>
          </div>
          {stage === "you" ? (
            <div className="mt-3 text-center">
              <button type="button" onClick={repeatQuestion} className="text-sm text-mist-400 hover:text-white">Ask that again</button>
            </div>
          ) : null}
        </div>
      ) : (
        <Button variant="ghost" className="mx-auto" onClick={onFinished} disabled={scored.done < scored.total}>
          {scored.done < scored.total ? "Almost there…" : "See results"}
        </Button>
      )}
    </div>
  );
}

function RoundButton({
  children,
  label,
  onClick,
  active = false,
  disabled = false,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={active || undefined}
      className={`flex h-14 w-14 items-center justify-center rounded-full ring-1 transition disabled:opacity-40 ${
        active ? "bg-white text-navy-900 ring-white" : "bg-navy-800 text-white ring-navy-600 hover:bg-navy-700"
      }`}
    >
      {children}
    </button>
  );
}

function Waveform({ level, active }: { level: number; active: boolean }) {
  const bars = [0.35, 0.6, 0.9, 1, 0.8, 0.55, 0.3];
  return (
    <div className="my-5 flex h-12 items-center justify-center gap-1.5" aria-hidden>
      {bars.map((w, i) => (
        <span
          key={i}
          className="w-1.5 rounded-full bg-lime-400 transition-[height] duration-75"
          style={{ height: `${active ? 6 + Math.min(1, level * 1.6) * 42 * w : 6}px`, opacity: active ? 1 : 0.35 }}
        />
      ))}
    </div>
  );
}

function PhoneIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.6a1 1 0 0 1-.25 1z" />
    </svg>
  );
}

function MicIcon({ off }: { off: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <rect x="9" y="2.5" width="6" height="12" rx="3" fill="currentColor" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21.5" />
      {off ? <path d="M4 4l16 16" strokeWidth="2.4" /> : null}
    </svg>
  );
}
