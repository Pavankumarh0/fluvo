"use client";

import { useEffect, useState } from "react";
import { InterviewerAvatar, type InterviewerMood } from "@/components/interviewer-avatar";
import { INTERVIEWER } from "@/config/interviewer";

/**
 * Decorative, looping demo of a real call: she asks, you answer, she reacts,
 * thinks, and asks a follow-up built on what you said. The script is an
 * illustrative example (labelled "Demo"). Reduced motion shows the final frame.
 */
type Line = { who: "her" | "you"; text: string; tag?: string };

const SCRIPT: { line?: Line; mood: InterviewerMood; status: string; ms: number }[] = [
  { line: { who: "her", text: "Tell me about a time you worked under pressure." }, mood: "speaking", status: "Asking…", ms: 2800 },
  {
    line: { who: "you", text: "At our college fest I handled the accounts. Two sponsors paid late, a week before the event…" },
    mood: "listening",
    status: "Listening…",
    ms: 3600,
  },
  { line: { who: "her", text: "Okay." }, mood: "speaking", status: "Speaking…", ms: 900 },
  { mood: "thinking", status: "Thinking…", ms: 1300 },
  {
    line: { who: "her", text: "You said two sponsors paid late. What did you do to keep the fest on budget?", tag: "Follow-up on your answer" },
    mood: "speaking",
    status: "Asking…",
    ms: 3600,
  },
  { mood: "listening", status: "Your turn", ms: 3200 },
];

const LAST = SCRIPT.length - 1;

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}

export function LiveCallDemo() {
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  const [seconds, setSeconds] = useState(134);

  useEffect(() => {
    if (reduced) return;
    const t = setTimeout(() => setStep((s) => (s >= LAST ? 0 : s + 1)), SCRIPT[step].ms);
    return () => clearTimeout(t);
  }, [step, reduced]);

  useEffect(() => {
    if (reduced) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [reduced]);

  const shown = reduced ? LAST : step;
  const frame = SCRIPT[shown];
  const lines = SCRIPT.slice(0, shown + 1)
    .map((s) => s.line)
    .filter((l): l is Line => Boolean(l))
    .slice(-3);
  const scored = shown >= 4;
  const clock = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

  return (
    <div className="relative mx-auto w-full max-w-[430px]" aria-hidden>
      <div className="glow-pulse absolute -inset-12 rounded-full bg-lime-400/15 blur-3xl" />

      {/* Phone */}
      <div className="ring-gradient relative rounded-[2.6rem] bg-navy-950 p-3 shadow-[0_50px_100px_-30px_rgb(0_0_0/0.9)]">
        <div className="bg-grid relative overflow-hidden rounded-[2.1rem] bg-navy-850 px-5 pb-6 pt-5">
          <div className="flex items-center justify-between text-[11px] text-mist-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="relative flex size-2">
                <span className="absolute inset-0 animate-ping rounded-full bg-success/70" />
                <span className="relative size-2 rounded-full bg-success" />
              </span>
              On call · {clock}
            </span>
            <span className="rounded-full bg-navy-700 px-2 py-0.5 font-semibold text-mist-300">Demo</span>
          </div>

          <div className="mt-4">
            <InterviewerAvatar mood={frame.mood} voiceLevel={frame.mood === "speaking" ? 0.55 : 0} micLevel={frame.mood === "listening" ? 0.5 : 0} size={132} />
          </div>
          <p className="mt-3 text-center font-display text-base font-bold text-white">
            {INTERVIEWER.name} <span className="font-normal text-mist-400">· {INTERVIEWER.title}</span>
          </p>
          <p className="mt-0.5 flex h-5 items-center justify-center gap-1.5 text-center text-xs font-semibold text-lime-400">
            {frame.mood === "thinking" ? (
              <span className="iv-dots inline-flex gap-0.5">
                <span className="size-1 rounded-full bg-lime-400" />
                <span className="size-1 rounded-full bg-lime-400" />
                <span className="size-1 rounded-full bg-lime-400" />
              </span>
            ) : null}
            {frame.status}
          </p>

          {/* Live transcript */}
          <div className="mt-4 flex h-[188px] flex-col justify-end gap-2 overflow-hidden">
            {lines.map((l) => (
              <div
                key={l.text}
                className={`bubble-in max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-snug ${
                  l.who === "her" ? "self-start rounded-bl-md bg-navy-700 text-mist-50" : "self-end rounded-br-md bg-lime-400 text-navy-900"
                }`}
              >
                {l.tag ? (
                  <span className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-lime-400">
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 16.8l-6.2 4.5 2.4-7.4L2 9.4h7.6z" /></svg>
                    {l.tag}
                  </span>
                ) : null}
                {l.text}
              </div>
            ))}
          </div>

          {/* Mic + controls */}
          <div className="mt-4 flex items-center justify-between rounded-full bg-navy-900/80 py-2 pl-4 pr-2 ring-1 ring-navy-700">
            <div className="wave flex h-6 items-center gap-[3px]">
              {Array.from({ length: 14 }, (_, i) => (
                <span
                  key={i}
                  className={`block w-[3px] rounded-full ${frame.mood === "listening" ? "bg-lime-400" : "bg-navy-500"}`}
                  style={{ height: `${10 + ((i * 7) % 14)}px`, animationDelay: `${(i % 5) * 0.12}s`, animationPlayState: frame.mood === "listening" ? "running" : "paused" }}
                />
              ))}
            </div>
            <span className="grid size-11 place-items-center rounded-full bg-danger text-white">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M3 15.5c5-4.6 13-4.6 18 0l-2.4 2.4-3.4-1.8v-2.6a12 12 0 0 0-6.4 0v2.6l-3.4 1.8z" />
              </svg>
            </span>
          </div>
        </div>
      </div>

      {/* Floating: live score */}
      <div
        className={`float absolute -left-6 bottom-16 w-52 rounded-2xl bg-white p-4 text-navy-900 shadow-2xl transition-all duration-500 sm:-left-20 ${
          scored ? "opacity-100" : "translate-y-3 opacity-0"
        }`}
        style={{ ["--float-rotate" as string]: "-3deg" }}
      >
        <p className="text-[10px] font-bold uppercase tracking-wider text-navy-500">Answer scored</p>
        <div className="mt-1 flex items-baseline gap-1">
          <span className="font-display text-3xl font-extrabold">82</span>
          <span className="text-sm text-navy-500">/ 100</span>
        </div>
        {[
          ["Structure", 84],
          ["Fluency", 79],
          ["Grammar", 86],
        ].map(([label, v]) => (
          <div key={label} className="mt-2">
            <div className="flex justify-between text-[11px] font-semibold text-navy-600">
              <span>{label}</span>
              <span>{(Number(v) / 10).toFixed(1)}</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-mist-100">
              <div key={`${label}-${scored}`} className="grow-x h-full rounded-full bg-navy-800" style={{ width: `${v}%` }} />
            </div>
          </div>
        ))}
      </div>

      {/* Floating: grammar fix */}
      <div className="float-slow absolute -right-3 -top-8 w-52 rounded-2xl bg-lime-400 p-3.5 text-navy-900 shadow-2xl sm:-right-14" style={{ ["--float-rotate" as string]: "3deg" }}>
        <p className="text-[10px] font-bold uppercase tracking-wider">Grammar fix</p>
        <p className="mt-1.5 text-xs leading-snug">
          <span className="relative inline-block opacity-60">
            I am having 1 year experience
            <span className="loop-strike absolute inset-x-0 top-1/2 h-px bg-navy-900" />
          </span>
          <span className="loop-fix mt-0.5 block font-semibold">I have one year of experience</span>
        </p>
      </div>
    </div>
  );
}
