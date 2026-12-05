"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RECORDING } from "@/config/options";
import { toWav16kMono } from "@/lib/audio/encode-wav";

export type RecorderState = "idle" | "requesting" | "recording" | "processing" | "ready" | "error";

export interface Recording {
  wav: Blob;
  url: string;
  durationSec: number;
}

export interface StartOptions {
  /**
   * Hands-free mode: stop automatically once the speaker has talked for a
   * while and then paused. Off by default (tap-to-stop).
   */
  autoStop?: { silenceMs?: number; minSpeechMs?: number };
  /** Called with the finished recording (or an error message) — handy for hands-free flows. */
  onDone?: (result: { recording: Recording } | { error: string }) => void;
}

/** Level (0..1 after the meter's x4 gain) above which a frame counts as speech. */
const SPEECH_LEVEL = 0.12;

function pickMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  return candidates.find((t) => MediaRecorder.isTypeSupported(t));
}

/**
 * Microphone recorder: live level meter, elapsed time, auto-stop at the max
 * length (and optionally on end-of-speech), and conversion to 16 kHz mono WAV for upload. Releases the
 * microphone whenever the component unmounts or is hidden.
 */
export function useRecorder() {
  const [state, setState] = useState<RecorderState>("idle");
  const [elapsed, setElapsed] = useState(0);
  const [level, setLevel] = useState(0);
  const [recording, setRecording] = useState<Recording | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mediaRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAtRef = useRef(0);
  const chunksRef = useRef<Blob[]>([]);
  const urlRef = useRef<string | null>(null);
  const onDoneRef = useRef<StartOptions["onDone"]>(undefined);
  const [speaking, setSpeaking] = useState(false);

  const releaseDevices = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    timerRef.current = null;
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    void ctxRef.current?.close().catch(() => {});
    ctxRef.current = null;
    setLevel(0);
    setSpeaking(false);
  }, []);

  const clearRecording = useCallback(() => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
    setRecording(null);
  }, []);

  const stop = useCallback(() => {
    const rec = mediaRef.current;
    if (rec && rec.state !== "inactive") rec.stop();
  }, []);

  const fail = useCallback((message: string) => {
    setError(message);
    setState("error");
    onDoneRef.current?.({ error: message });
  }, []);

  const start = useCallback(async (opts: StartOptions = {}) => {
    setError(null);
    clearRecording();
    onDoneRef.current = opts.onDone;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      fail("Recording isn't supported in this browser. Try the latest Chrome, Edge or Safari.");
      return;
    }
    setState("requesting");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch (err) {
      const name = err instanceof Error ? err.name : "";
      fail(
        name === "NotAllowedError"
          ? "Microphone access was blocked. Allow microphone access in your browser settings, then try again."
          : name === "NotFoundError"
            ? "No microphone was found. Connect one and try again."
            : "We couldn't start your microphone. Please try again.",
      );
      return;
    }
    streamRef.current = stream;

    // Live input level for the visualiser.
    try {
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(analyser);
      ctxRef.current = ctx;
      const buf = new Uint8Array(analyser.fftSize);
      const silenceMs = opts.autoStop?.silenceMs ?? 2200;
      const minSpeechMs = opts.autoStop?.minSpeechMs ?? 1500;
      let speechMs = 0;
      let lastVoiceAt = 0;
      let lastFrameAt = performance.now();
      let wasSpeaking = false;
      const tick = () => {
        analyser.getByteTimeDomainData(buf);
        let sum = 0;
        for (const v of buf) sum += ((v - 128) / 128) ** 2;
        const lvl = Math.min(1, Math.sqrt(sum / buf.length) * 4);
        setLevel(lvl);
        const now = performance.now();
        const dt = now - lastFrameAt;
        lastFrameAt = now;
        const voiced = lvl > SPEECH_LEVEL;
        if (voiced) {
          speechMs += dt;
          lastVoiceAt = now;
        }
        if (voiced !== wasSpeaking) {
          wasSpeaking = voiced;
          setSpeaking(voiced);
        }
        if (
          opts.autoStop &&
          speechMs >= minSpeechMs &&
          now - lastVoiceAt >= silenceMs &&
          (Date.now() - startedAtRef.current) / 1000 >= RECORDING.minSeconds
        ) {
          stop();
          return;
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      /* meter is optional */
    }

    const mimeType = pickMimeType();
    const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    mediaRef.current = rec;
    chunksRef.current = [];
    rec.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data);
    rec.onstop = async () => {
      const seconds = (Date.now() - startedAtRef.current) / 1000;
      releaseDevices();
      const raw = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
      chunksRef.current = [];
      if (raw.size === 0) {
        fail("The recording came out empty. Please try again.");
        return;
      }
      setState("processing");
      try {
        const { wav, durationSec, peak } = await toWav16kMono(raw, RECORDING.sampleRate);
        if (peak < 0.01) {
          fail("We couldn't hear anything. Check that the right microphone is selected and unmuted.");
          return;
        }
        const url = URL.createObjectURL(wav);
        urlRef.current = url;
        const result = { wav, url, durationSec: durationSec || seconds };
        setRecording(result);
        setState("ready");
        onDoneRef.current?.({ recording: result });
      } catch {
        fail("We couldn't process that recording. Please try again.");
      }
    };

    rec.start(1000);
    startedAtRef.current = Date.now();
    setElapsed(0);
    setState("recording");
    timerRef.current = setInterval(() => {
      const s = (Date.now() - startedAtRef.current) / 1000;
      setElapsed(s);
      if (s >= RECORDING.maxSeconds) stop();
    }, 200);
  }, [clearRecording, fail, releaseDevices, stop]);

  const reset = useCallback(() => {
    const rec = mediaRef.current;
    if (rec && rec.state !== "inactive") {
      rec.onstop = null;
      rec.stop();
    }
    onDoneRef.current = undefined;
    releaseDevices();
    clearRecording();
    setError(null);
    setElapsed(0);
    setSpeaking(false);
    setState("idle");
  }, [clearRecording, releaseDevices]);

  // Release the mic if the screen unmounts or is hidden by navigation.
  useEffect(() => () => reset(), [reset]);

  return { state, elapsed, level, speaking, recording, error, start, stop, reset };
}
