"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LineId } from "@/config/interviewer";
import { api } from "@/lib/api-client";

export type VoiceRequest =
  | { kind: "line"; sessionId: string; lineId: LineId }
  | { kind: "question"; sessionId: string; questionId: string }
  /** Audio that arrived with the server's reply (her personal reaction + next question). */
  | { kind: "inline"; key: string; audio: Blob };

/** Trailing silence (ms) skipped at the end of each clip; Sarvam clips end with ~200–350 ms of it. */
const TAIL_TRIM_MS = 180;

const keyOf = (r: VoiceRequest) =>
  r.kind === "line" ? `line:${r.lineId}` : r.kind === "inline" ? `inline:${r.key}` : `q:${r.questionId}`;

/** 50 ms of silence, used to unlock audio playback inside the user's tap (iOS Safari). */
function silentWavUrl(): string {
  const samples = 400;
  const buf = new ArrayBuffer(44 + samples * 2);
  const v = new DataView(buf);
  const w = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF");
  v.setUint32(4, 36 + samples * 2, true);
  w(8, "WAVEfmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true);
  v.setUint32(28, 16000, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  w(36, "data");
  v.setUint32(40, samples * 2, true);
  return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
}

/**
 * The interviewer's voice for conversational mode: prefetches server TTS,
 * plays one clip at a time through a single (gesture-unlocked) audio element,
 * resolves when the clip ends, and exposes a live output level for lip-sync.
 */
export function useInterviewerVoice() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const cache = useRef(new Map<string, Promise<string>>());
  const finishRef = useRef<(() => void) | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [level, setLevel] = useState(0);

  const fetchClip = useCallback((req: VoiceRequest): Promise<string> => {
    const key = keyOf(req);
    let p = cache.current.get(key);
    if (!p && req.kind === "inline") {
      p = Promise.resolve(URL.createObjectURL(req.audio));
      cache.current.set(key, p);
    }
    if (!p) {
      p = api
        .blob("/api/tts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(req) })
        .then((b) => URL.createObjectURL(b));
      // Don't keep failures cached — a later call should retry.
      p.catch(() => cache.current.delete(key));
      cache.current.set(key, p);
    }
    return p;
  }, []);

  const prefetch = useCallback((req: VoiceRequest) => void fetchClip(req).catch(() => {}), [fetchClip]);

  /** Call synchronously inside a tap/click so later playback is allowed on every browser. */
  const unlock = useCallback(() => {
    if (!audioRef.current) {
      const audio = new Audio();
      audio.preload = "auto";
      audioRef.current = audio;
      try {
        const ctx = new AudioContext();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        ctx.createMediaElementSource(audio).connect(analyser);
        analyser.connect(ctx.destination);
        ctxRef.current = ctx;
        analyserRef.current = analyser;
      } catch {
        /* lip-sync is optional; audio still plays directly */
      }
    }
    void ctxRef.current?.resume().catch(() => {});
    const audio = audioRef.current;
    audio.src = silentWavUrl();
    void audio.play().catch(() => {});
  }, []);

  const stopMeter = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    setLevel(0);
  }, []);

  const startMeter = useCallback(() => {
    const analyser = analyserRef.current;
    if (!analyser) return;
    const buf = new Uint8Array(analyser.fftSize);
    const tick = () => {
      analyser.getByteTimeDomainData(buf);
      let sum = 0;
      for (const x of buf) sum += ((x - 128) / 128) ** 2;
      setLevel(Math.min(1, Math.sqrt(sum / buf.length) * 5));
      rafRef.current = requestAnimationFrame(tick);
    };
    tick();
  }, []);

  /** Stop speaking now; a pending `say` resolves immediately. */
  const stop = useCallback(() => {
    audioRef.current?.pause();
    finishRef.current?.();
  }, []);

  /** Speak a clip and resolve when it finishes (or is stopped). Rejects only if the audio can't be fetched. */
  const say = useCallback(
    async (req: VoiceRequest): Promise<void> => {
      const url = await fetchClip(req);
      const audio = audioRef.current ?? new Audio();
      audioRef.current = audio;
      finishRef.current?.();
      await new Promise<void>((resolve) => {
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          audio.onended = null;
          audio.onerror = null;
          finishRef.current = null;
          stopMeter();
          setSpeaking(false);
          resolve();
        };
        finishRef.current = finish;
        audio.onended = finish;
        audio.onerror = finish;
        audio.src = url;
        setSpeaking(true);
        startMeter();
        // If playback is blocked, don't hang the interview — just move on (captions are on screen).
        audio
          .play()
          .then(() => {
            // TTS clips end with ~0.2–0.35 s of silence: hand the turn over just
            // before it so replies feel immediate (the silent tail keeps playing).
            const leftMs = (audio.duration - audio.currentTime) * 1000 - TAIL_TRIM_MS;
            if (Number.isFinite(leftMs) && leftMs > 0) setTimeout(finish, leftMs);
          })
          .catch(finish);
      });
    },
    [fetchClip, startMeter, stopMeter],
  );

  useEffect(() => {
    const clips = cache.current;
    return () => {
      audioRef.current?.pause();
      finishRef.current?.();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      void ctxRef.current?.close().catch(() => {});
      // A media element can only be wired to one AudioContext: start fresh on remount.
      audioRef.current = null;
      ctxRef.current = null;
      analyserRef.current = null;
      clips.forEach((p) => void p.then((u) => URL.revokeObjectURL(u)).catch(() => {}));
      clips.clear();
    };
  }, []);

  return { unlock, prefetch, say, stop, speaking, level };
}
