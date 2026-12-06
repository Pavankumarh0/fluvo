"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { InterviewerAvatar, type InterviewerMood } from "@/components/interviewer-avatar";
import { Button } from "@/components/ui/button";
import { InlineError, Spinner } from "@/components/ui/states";
import { INTERVIEWER, LINE_IDS, beatFor, lineText, type LineId } from "@/config/interviewer";
import { labelFor, ROLES, type RoleId } from "@/config/options";
import { useCallAudio, type BargeMode, type FinishedAnswer } from "@/hooks/use-call-audio";
import { useInterviewerVoice, type VoiceRequest } from "@/hooks/use-interviewer-voice";
import { ClientApiError, api } from "@/lib/api-client";
import { formatDuration } from "@/lib/format";
import type { Attempt, Question, SessionDetail } from "@/lib/types";

type Stage = "precall" | "connecting" | "her" | "thinking" | "you" | "wrapping" | "error";

/** The interviewer's adaptive reply, generated on the server from what the candidate said. */
interface NextTurn {
  action: "follow_up" | "next" | "end";
  /** Caption: reaction + question (or closing line). */
  text: string;
  reaction: string;
  question: Question | null;
  /** Her reaction's audio (base64). The question/closing audio is fetched by id. */
  audio: string[] | null;
  mimeType: string | null;
}

/** Longest we wait for her reply before falling back to the planned script. */
const REPLY_TIMEOUT_MS = 15000;

function b64ToBlob(b64: string, type: string): Blob {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type });
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const nowMs = () => Date.now();

/**
 * Phone-call style, adaptive interview. The mic stays open for the whole call.
 * When the candidate pauses she gives an instant beat ("Okay."), the answer is
 * transcribed, and the server decides her reply from what they actually said:
 * a reaction plus either a follow-up on their words or the next planned topic.
 * Candidates can talk over her (barge-in) to carry on an answer or start early.
 * Scoring runs in the background; feedback comes after the call.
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

  const [questions, setQuestions] = useState<Question[]>(session.questions);
  const qsRef = useRef<Question[]>(session.questions);
  const planned = questions.filter((q) => !q.followUpOf);
  const total = planned.length;
  const role: RoleId | null = session.role ?? null;

  /** Mounted (false after unmount/hide). */
  const alive = useRef(true);
  /** The call is over (ended by the user or finished) — stop every turn-taking flow. */
  const ended = useRef(false);
  const live = () => alive.current && !ended.current;
  const interrupted = useRef(false);
  const firstTopic = session.questions[startIndex] ?? session.questions[0];
  const current = useRef({ q: firstTopic, elaborated: false, interruptions: 0, answering: false });
  const turnCount = useRef(0);
  const [currentQ, setCurrentQ] = useState<Question | undefined>(firstTopic);
  const pending = useRef<Promise<unknown>[]>([]);
  const callStart = useRef(0);

  const lineReq = (lineId: LineId): VoiceRequest => ({ kind: "line", sessionId, lineId });
  const questionReq = (q: Question): VoiceRequest => ({ kind: "question", sessionId, questionId: q.id });
  const topicOf = (q: Question) => q.followUpOf ?? q.id;
  /** Next planned topic after the one `q` belongs to (used when her live reply isn't available). */
  const nextPlannedAfter = (q: Question) => {
    const plan = qsRef.current.filter((x) => !x.followUpOf);
    const at = plan.findIndex((x) => x.id === topicOf(q));
    return at >= 0 ? (plan[at + 1] ?? null) : null;
  };

  useEffect(() => {
    alive.current = true;
    ended.current = false;
    voice.prefetch(lineReq("intro"));
    if (firstTopic) voice.prefetch(questionReq(firstTopic));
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
  async function her(req: VoiceRequest | null, text: string, barge: BargeMode): Promise<"done" | "interrupted"> {
    mic.herTurn();
    // Echo guard: if she keeps getting "interrupted", stop listening for barge-in this turn.
    mic.setBargeIn(current.current.interruptions < 3 ? barge : "none");
    interrupted.current = false;
    if (!live()) return "done";
    setStage("her");
    setCaption(text);
    try {
      if (!req) throw new Error("no audio"); // caption only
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

  /** Put question `q` on the floor. `spoken` is her reply clip (reaction + question) when it came from the server. */
  async function ask(q: Question, { intro = false, spoken }: { intro?: boolean; spoken?: { reqs: (VoiceRequest | null)[]; text: string } } = {}) {
    if (!live()) return;
    setCurrentQ(q);
    const plan = qsRef.current.filter((x) => !x.followUpOf);
    setIndex(Math.max(0, plan.findIndex((x) => x.id === topicOf(q))));
    current.current = { q, elaborated: false, interruptions: 0, answering: false };
    if (intro) await her(lineReq("intro"), lineText("intro", role), "none");
    if (!live()) return;
    // Talking over the question = starting the answer early.
    for (const req of spoken?.reqs ?? [questionReq(q)]) {
      if ((await her(req, spoken?.text ?? q.text, "interrupt")) === "interrupted" || !live()) break;
    }
    if (!live()) return;
    // Warm the fallback path while they answer.
    const next = nextPlannedAfter(q);
    if (next) voice.prefetch(questionReq(next));
    giveFloor({ fresh: true });
  }

  /* --------------------------- turn events --------------------------- */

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

    // Instant beat so the line never goes dead; talking over it continues the answer.
    const beat = beatFor(turnCount.current++);
    const outcome = await her(lineReq(beat), lineText(beat, role), "continue");
    if (!live()) return;
    if (outcome === "interrupted") return giveFloor({ fresh: false }); // they weren't done

    // She thinks about what they said: transcribe + decide her reply in one request.
    setStage("thinking");
    setCaption(null);
    const q = turn.q;
    const answer = await mic.finishAnswer();
    const next = answer ? await Promise.race([submit(q, answer, { converse: true }), sleep(REPLY_TIMEOUT_MS).then(() => null)]) : null;
    if (!live()) return;

    if (next) {
      if (next.question && !qsRef.current.some((x) => x.id === next.question!.id)) {
        qsRef.current = [...qsRef.current, next.question];
        setQuestions(qsRef.current);
      }
      // Reaction (arrived with the reply), then the question or closing line. Start
      // loading that second clip now so it's ready when the reaction ends.
      const tail: VoiceRequest = next.question ? questionReq(next.question) : lineReq("outro");
      voice.prefetch(tail);
      const reaction = (next.audio ?? []).map(
        (b64, n): VoiceRequest => ({ kind: "inline", key: `${q.id}:${turnCount.current}:${n}`, audio: b64ToBlob(b64, next.mimeType ?? "audio/mpeg") }),
      );
      // No reaction audio but there was a reaction: show it as a caption for a natural reading time.
      const spoken: { reqs: (VoiceRequest | null)[]; text: string } = {
        reqs: [...(reaction.length ? reaction : next.reaction ? [null] : []), tail],
        text: next.text,
      };
      if (next.action === "end" || !next.question) {
        for (const req of spoken.reqs) await her(req, spoken.text, "none");
        return void wrapUp();
      }
      return void ask(next.question, { spoken });
    }

    // No live reply (network, timeout or unclear audio): carry on with the planned script.
    const fallback = nextPlannedAfter(q);
    if (!fallback) {
      await her(lineReq("outro"), lineText("outro", role), "none");
      return void wrapUp();
    }
    void ask(fallback);
  }

  /* ------------------------ background pipeline ------------------------ */

  /**
   * Upload + transcribe an answer; with `converse`, resolves as soon as her reply
   * is ready. Scoring then continues in the background.
   */
  function submit(q: Question, answer: FinishedAnswer, { converse = false } = {}): Promise<NextTurn | null> {
    const questionId = q.id;
    setScored((s) => ({ ...s, total: s.total + 1 }));
    let resolveReply: (n: NextTurn | null) => void = () => {};
    const reply = new Promise<NextTurn | null>((r) => (resolveReply = r));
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
        if (converse) form.append("converse", "1");
        try {
          const res = await api.upload<{ attempt: Attempt; next?: NextTurn | null }>("/api/answers", form);
          attempt = res.attempt;
          resolveReply(res.next ?? null);
        } catch (err) {
          const retryable = !(err instanceof ClientApiError) || err.retryable || err.status === 0;
          if (!retryable) break;
          await sleep(1000 * (n + 1));
        }
      }
      resolveReply(null);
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
    })().finally(() => {
      resolveReply(null);
      setScored((s) => ({ ...s, done: s.done + 1 }));
    });
    pending.current.push(job);
    return reply;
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
    planned.forEach((q) => voice.prefetch(questionReq(q)));
    try {
      await mic.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "We couldn't start your microphone.");
      setStage("error");
      return;
    }
    callStart.current = nowMs();
    setCallSeconds(0);
    await sleep(400);
    if (current.current.q) void ask(current.current.q, { intro: true });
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
    if (current.current.q) void ask(current.current.q);
  }

  function doneTalking() {
    void endOfTurn(Number.MAX_SAFE_INTEGER, { forced: true });
  }

  // Re-bind every render so handlers see the latest state (events fire from the mic loop, never during render).
  useEffect(() => {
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
  });

  /* ------------------------------- view ------------------------------- */

  const mood: InterviewerMood =
    stage === "her" ? "speaking" : stage === "you" ? "listening" : stage === "wrapping" || stage === "connecting" || stage === "thinking" ? "thinking" : "idle";
  const roleLabel = role ? labelFor(ROLES, role) : "Interview";
  const remaining = Math.max(1, total - planned.filter((q) => answered.has(q.id)).length);

  if (stage === "precall" || stage === "error") {
    return (
      <div className="flex min-h-[calc(100dvh-7rem)] flex-col items-center pb-6 pt-6 text-center animate-fade-up">
        <InterviewerAvatar mood="idle" size={190} />
        <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-lime-400">{roleLabel} interview call</p>
        <h1 className="mt-2 font-display text-[1.8rem] font-extrabold leading-tight text-white">
          {startIndex > 0 ? `Continue your call with ${INTERVIEWER.name}` : `Call with ${INTERVIEWER.name}`}
        </h1>
        <p className="mt-1 text-mist-400">
          {INTERVIEWER.title} · {remaining} topic{remaining === 1 ? "" : "s"} · about {Math.max(3, remaining * 3)} min
        </p>
        <ul className="mt-6 w-full max-w-sm space-y-2.5 rounded-[var(--radius-card)] border border-navy-700 bg-navy-850 p-5 text-left text-sm text-mist-200">
          <li>📞 It works like a phone call: she talks, you answer, no buttons.</li>
          <li>💬 She listens and asks follow-ups based on what you say.</li>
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
          {currentQ?.followUpOf ? "Follow-up · " : ""}Topic {Math.min(index + 1, total)} of {total}
        </span>
      </header>
      <div className="mt-3 flex gap-1.5" aria-hidden>
        {planned.map((q, i) => (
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
                : stage === "thinking"
                  ? "Thinking…"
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
            <p className="text-sm text-mist-400 text-balance">{currentQ?.text}</p>
            <Waveform level={mic.level} active={!mic.muted} />
            <p className="font-display text-lg font-bold tabular-nums text-mist-200">{formatDuration(mic.answerElapsed)}</p>
            <details className="mt-3 text-sm text-mist-400">
              <summary className="cursor-pointer select-none text-mist-300">Need a hint?</summary>
              <p className="mt-1">{currentQ?.tip}</p>
            </details>
          </div>
        ) : null}
        {stage === "thinking" ? (
          <div className="iv-dots flex justify-center gap-1.5 pt-3" aria-hidden>
            <span className="size-2 rounded-full bg-lime-400" />
            <span className="size-2 rounded-full bg-lime-400" />
            <span className="size-2 rounded-full bg-lime-400" />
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
