"use client";

import { Spinner } from "./ui/states";

/** "Listen" toggle for server-generated speech. */
export function SpeakButton({
  playing,
  loading,
  onClick,
  label = "Listen",
  tone = "dark",
}: {
  playing: boolean;
  loading: boolean;
  onClick: () => void;
  label?: string;
  tone?: "dark" | "light";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={playing}
      className={`inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-sm font-semibold transition ${
        tone === "light" ? "bg-navy-900/10 text-navy-900 hover:bg-navy-900/20" : "bg-navy-800 text-white ring-1 ring-navy-600 hover:bg-navy-700"
      }`}
    >
      {loading ? (
        <Spinner size={14} />
      ) : playing ? (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /></svg>
      )}
      {playing ? "Stop" : label}
    </button>
  );
}
