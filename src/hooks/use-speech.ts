"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, errorMessage } from "@/lib/api-client";

type SpeechRequest = { kind: "question" | "feedback" | "example"; sessionId: string; questionId?: string; attemptId?: string };

/**
 * Plays server-generated speech on request. Audio is fetched only when the user
 * taps "Listen" and kept in memory so replays don't cost another request.
 */
export function useSpeech() {
  const cache = useRef(new Map<string, string>());
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const stop = useCallback(() => {
    audioRef.current?.pause();
    audioRef.current = null;
    setPlayingKey(null);
  }, []);

  const toggle = useCallback(
    async (req: SpeechRequest) => {
      const key = `${req.kind}:${req.sessionId}:${req.questionId ?? ""}:${req.attemptId ?? ""}`;
      if (playingKey === key) return stop();
      stop();
      setError(null);
      let url = cache.current.get(key);
      if (!url) {
        setLoadingKey(key);
        try {
          const blob = await api.blob("/api/tts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(req),
          });
          url = URL.createObjectURL(blob);
          cache.current.set(key, url);
        } catch (e) {
          setError(errorMessage(e));
          return;
        } finally {
          setLoadingKey(null);
        }
      }
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => setPlayingKey(null);
      setPlayingKey(key);
      audio.play().catch(() => setPlayingKey(null));
    },
    [playingKey, stop],
  );

  useEffect(() => {
    const urls = cache.current;
    return () => {
      audioRef.current?.pause();
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
    };
  }, []);

  const keyFor = (req: SpeechRequest) => `${req.kind}:${req.sessionId}:${req.questionId ?? ""}:${req.attemptId ?? ""}`;
  return { toggle, stop, playingKey, loadingKey, error, keyFor };
}
