"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RECORDING } from "@/config/options";
import { toWav16kMono } from "@/lib/audio/encode-wav";

/**
 * Continuous microphone for a phone-call style interview.
 *
 * The mic stays open for the whole call. A voice-activity loop runs every
 * frame and raises turn-taking events:
 *  - while the candidate has the floor ("listening"): end-of-turn after a
 *    short pause (shorter once they've said a fair amount), and a nudge if
 *    they stay silent for a long time;
 *  - while the interviewer is talking ("her-turn"): barge-in when the
 *    candidate starts speaking over her.
 * Each answer is recorded with its own MediaRecorder on the shared stream; it
 * can be paused while the interviewer reacts and resumed if the candidate
 * carries on, so one answer stays one recording.
 */

export interface CallEvents {
  onEndOfTurn: (speechMs: number) => void;
  onBargeIn: () => void;
  onLongSilence: () => void;
}

export interface FinishedAnswer {
  wav: Blob;
  durationSec: number;
  peak: number;
  speechMs: number;
}

type Mode = "off" | "her-turn" | "listening" | "paused";

/** Mic level (0..1 after x4 gain) treated as speech. */
const SPEECH_LEVEL = 0.12;
/**
 * Talking over the interviewer. "interrupt" (over a question) needs louder,
 * longer speech so echo of her voice can't trigger it; "continue" (over a
 * short reaction like "Thank you") is quicker, because then the candidate is
 * just carrying on with the answer they hadn't finished.
 */
const BARGE = {
  interrupt: { level: 0.28, ms: 450 },
  continue: { level: 0.18, ms: 250 },
} as const;
export type BargeMode = "none" | keyof typeof BARGE;
/**
 * Pause that ends a turn. Phone-call turn gaps are well under a second, so
 * once the candidate has said a fair amount we answer after ~0.7 s; early in
 * an answer (still collecting thoughts) we wait a bit longer. A premature
 * reaction is cheap: talking over it simply continues the answer.
 */
const SILENCE_SHORT_ANSWER_MS = 1200;
const SILENCE_LONG_ANSWER_MS = 700;
const LONG_ANSWER_SPEECH_MS = 3000;
const MIN_SPEECH_FOR_TURN_MS = 600;
const LONG_SILENCE_MS = 15000;

function pickMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  return ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"].find((t) =>
    MediaRecorder.isTypeSupported(t),
  );
}

export function useCallAudio() {
  const [level, setLevel] = useState(0);
  const [voiced, setVoiced] = useState(false);
  const [muted, setMutedState] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const events = useRef<CallEvents | null>(null);
  const modeRef = useRef<Mode>("off");
  const mutedRef = useRef(false);
  const bargeMode = useRef<BargeMode>("interrupt");
  // Per-answer VAD bookkeeping (refs: read every frame, no re-render).
  const turn = useRef({ speechMs: 0, lastVoiceAt: 0, startedAt: 0, ended: false, nudged: false, bargeMs: 0, recordedMs: 0, segmentStart: 0 });

  const setEvents = useCallback((e: CallEvents) => {
    events.current = e;
  }, []);

  const setMuted = useCallback((m: boolean) => {
    mutedRef.current = m;
    setMutedState(m);
    streamRef.current?.getAudioTracks().forEach((t) => (t.enabled = !m));
  }, []);

  const setBargeIn = useCallback((mode: BargeMode) => {
    bargeMode.current = mode;
  }, []);

  /** Open the mic for the call. Throws an Error with a user-facing message. */
  const open = useCallback(async () => {
    if (streamRef.current) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      throw new Error("Voice calls aren't supported in this browser. Try the latest Chrome, Edge or Safari.");
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch (err) {
      const name = err instanceof Error ? err.name : "";
      throw new Error(
        name === "NotAllowedError"
          ? "Microphone access was blocked. Allow the microphone for this site in your browser settings, then try again."
          : name === "NotFoundError"
            ? "No microphone was found. Connect one and try again."
            : "We couldn't start your microphone. Please try again.",
      );
    }
    streamRef.current = stream;
    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    ctx.createMediaStreamSource(stream).connect(analyser);
    ctxRef.current = ctx;
    const buf = new Uint8Array(analyser.fftSize);
    let last = performance.now();
    let wasVoiced = false;

    const tick = () => {
      analyser.getByteTimeDomainData(buf);
      let sum = 0;
      for (const x of buf) sum += ((x - 128) / 128) ** 2;
      const lvl = mutedRef.current ? 0 : Math.min(1, Math.sqrt(sum / buf.length) * 4);
      const now = performance.now();
      const dt = Math.min(100, now - last);
      last = now;
      setLevel(lvl);
      const isVoice = lvl > SPEECH_LEVEL;
      if (isVoice !== wasVoiced) {
        wasVoiced = isVoice;
        setVoiced(isVoice);
      }

      const t = turn.current;
      const mode = modeRef.current;
      if (mode === "listening") {
        if (isVoice) {
          t.speechMs += dt;
          t.lastVoiceAt = now;
        }
        const silenceNeeded = t.speechMs >= LONG_ANSWER_SPEECH_MS ? SILENCE_LONG_ANSWER_MS : SILENCE_SHORT_ANSWER_MS;
        const recordedSec = (t.recordedMs + (now - t.segmentStart)) / 1000;
        if (!t.ended && t.speechMs >= MIN_SPEECH_FOR_TURN_MS && now - t.lastVoiceAt >= silenceNeeded) {
          t.ended = true;
          events.current?.onEndOfTurn(t.speechMs);
        } else if (!t.ended && recordedSec >= RECORDING.maxSeconds - 0.5) {
          t.ended = true; // hard cap: wrap the answer up
          events.current?.onEndOfTurn(Math.max(t.speechMs, LONG_ANSWER_SPEECH_MS));
        } else if (!t.nudged && t.speechMs < 300 && now - t.startedAt >= LONG_SILENCE_MS) {
          t.nudged = true;
          events.current?.onLongSilence();
        }
      } else if (mode === "her-turn" && bargeMode.current !== "none") {
        const b = BARGE[bargeMode.current];
        t.bargeMs = lvl > b.level ? t.bargeMs + dt : Math.max(0, t.bargeMs - dt * 2);
        if (t.bargeMs >= b.ms) {
          t.bargeMs = 0;
          events.current?.onBargeIn();
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    tick();
  }, []);

  /** The interviewer is talking: listen only for barge-in. */
  const herTurn = useCallback(() => {
    if (recRef.current?.state === "recording") {
      recRef.current.pause();
      turn.current.recordedMs += performance.now() - turn.current.segmentStart;
    }
    turn.current.bargeMs = 0;
    modeRef.current = "her-turn";
  }, []);

  /** Start recording a fresh answer. */
  const startAnswer = useCallback(() => {
    const stream = streamRef.current;
    if (!stream) return;
    const mime = pickMimeType();
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    chunksRef.current = [];
    rec.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data);
    rec.start(1000);
    recRef.current = rec;
    const now = performance.now();
    turn.current = { speechMs: 0, lastVoiceAt: now, startedAt: now, ended: false, nudged: false, bargeMs: 0, recordedMs: 0, segmentStart: now };
    setElapsed(0);
    modeRef.current = "listening";
  }, []);

  /** Candidate carries on (barge-in during her reaction, or after a nudge): same recording continues. */
  const resumeAnswer = useCallback(() => {
    const rec = recRef.current;
    if (!rec) return;
    if (rec.state === "paused") rec.resume();
    const now = performance.now();
    Object.assign(turn.current, { lastVoiceAt: now, ended: false, bargeMs: 0, segmentStart: now });
    modeRef.current = "listening";
  }, []);

  /** Finish the current answer and encode it for upload. */
  const finishAnswer = useCallback(async (): Promise<FinishedAnswer | null> => {
    const rec = recRef.current;
    recRef.current = null;
    const speechMs = turn.current.speechMs;
    modeRef.current = "her-turn";
    if (!rec || rec.state === "inactive") return null;
    const raw = await new Promise<Blob>((resolve) => {
      rec.onstop = () => resolve(new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" }));
      rec.stop();
    });
    chunksRef.current = [];
    if (raw.size === 0) return null;
    try {
      const { wav, durationSec, peak } = await toWav16kMono(raw, RECORDING.sampleRate);
      return { wav, durationSec, peak, speechMs };
    } catch {
      return null;
    }
  }, []);

  const discardAnswer = useCallback(() => {
    const rec = recRef.current;
    recRef.current = null;
    if (rec && rec.state !== "inactive") {
      rec.onstop = null;
      rec.stop();
    }
    chunksRef.current = [];
    modeRef.current = "her-turn";
  }, []);

  const close = useCallback(() => {
    discardAnswer();
    modeRef.current = "off";
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    void ctxRef.current?.close().catch(() => {});
    ctxRef.current = null;
    setLevel(0);
    setVoiced(false);
  }, [discardAnswer]);

  // Answer timer for the UI (only counts while the candidate has the floor).
  useEffect(() => {
    const id = setInterval(() => {
      const t = turn.current;
      if (modeRef.current === "listening") setElapsed((t.recordedMs + performance.now() - t.segmentStart) / 1000);
    }, 250);
    return () => clearInterval(id);
  }, []);

  useEffect(() => () => close(), [close]);

  return {
    open,
    close,
    setEvents,
    setMuted,
    setBargeIn,
    herTurn,
    startAnswer,
    resumeAnswer,
    finishAnswer,
    discardAnswer,
    level,
    voiced,
    muted,
    answerElapsed: elapsed,
  };
}
