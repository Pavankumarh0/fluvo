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

function pickMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  return candidates.find((t) => MediaRecorder.isTypeSupported(t));
}

/**
 * Microphone recorder: live level meter, elapsed time, auto-stop at the max
 * length, and conversion to 16 kHz mono WAV for upload. Releases the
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

  const start = useCallback(async () => {
    setError(null);
    clearRecording();
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Recording isn't supported in this browser. Try the latest Chrome, Edge or Safari.");
      setState("error");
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
      setError(
        name === "NotAllowedError"
          ? "Microphone access was blocked. Allow microphone access in your browser settings, then try again."
          : name === "NotFoundError"
            ? "No microphone was found. Connect one and try again."
            : "We couldn't start your microphone. Please try again.",
      );
      setState("error");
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
      const tick = () => {
        analyser.getByteTimeDomainData(buf);
        let sum = 0;
        for (const v of buf) sum += ((v - 128) / 128) ** 2;
        setLevel(Math.min(1, Math.sqrt(sum / buf.length) * 4));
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
        setError("The recording came out empty. Please try again.");
        setState("error");
        return;
      }
      setState("processing");
      try {
        const { wav, durationSec, peak } = await toWav16kMono(raw, RECORDING.sampleRate);
        if (peak < 0.01) {
          setError("We couldn't hear anything. Check that the right microphone is selected and unmuted.");
          setState("error");
          return;
        }
        const url = URL.createObjectURL(wav);
        urlRef.current = url;
        setRecording({ wav, url, durationSec: durationSec || seconds });
        setState("ready");
      } catch {
        setError("We couldn't process that recording. Please try again.");
        setState("error");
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
  }, [clearRecording, releaseDevices, stop]);

  const reset = useCallback(() => {
    const rec = mediaRef.current;
    if (rec && rec.state !== "inactive") {
      rec.onstop = null;
      rec.stop();
    }
    releaseDevices();
    clearRecording();
    setError(null);
    setElapsed(0);
    setState("idle");
  }, [clearRecording, releaseDevices]);

  // Release the mic if the screen unmounts or is hidden by navigation.
  useEffect(() => () => reset(), [reset]);

  return { state, elapsed, level, recording, error, start, stop, reset };
}
