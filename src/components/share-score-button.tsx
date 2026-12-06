"use client";

import { useState } from "react";
import { BRAND } from "@/config/brand";
import { api, errorMessage } from "@/lib/api-client";

/**
 * Shares a public score card (score, role and answer count only; never the
 * answers). Uses the native share sheet with the card image where supported,
 * otherwise WhatsApp or copying the link.
 */
export function ShareScoreButton({ sessionId, score }: { sessionId: string; score: number }) {
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  async function ensureUrl(): Promise<string> {
    if (url) return url;
    const { shareId } = await api.send<{ shareId: string }>(`/api/sessions/${sessionId}/share`, "POST");
    const u = `${window.location.origin}/share/${shareId}`;
    setUrl(u);
    return u;
  }

  async function share() {
    setBusy(true);
    setNote(null);
    try {
      const u = await ensureUrl();
      const text = `I scored ${score}/100 on a live AI mock interview with ${BRAND.name}. Can you beat it?`;
      if (navigator.share) {
        let files: File[] | undefined;
        try {
          const img = await fetch(`${u}/card`).then((r) => (r.ok ? r.blob() : null));
          const f = img ? new File([img], "score-card.png", { type: img.type || "image/png" }) : null;
          if (f && navigator.canShare?.({ files: [f] })) files = [f];
        } catch {
          /* share without the image */
        }
        try {
          await navigator.share({ title: `${BRAND.name} score card`, text, url: u, ...(files ? { files } : {}) });
          return;
        } catch (err) {
          if (err instanceof DOMException && err.name === "AbortError") return;
        }
      }
      try {
        await navigator.clipboard.writeText(`${text} ${u}`);
        setNote("Link copied. Paste it anywhere.");
      } catch {
        setNote(u);
      }
    } catch (err) {
      setNote(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <button
          type="button"
          onClick={() => void share()}
          disabled={busy}
          className="flex h-14 items-center justify-center gap-2 rounded-full bg-white font-display font-semibold text-navy-900 transition hover:bg-mist-100 disabled:opacity-60"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M12 3v13M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />
          </svg>
          {busy ? "Preparing card…" : "Share my score card"}
        </button>
        <button
          type="button"
          aria-label="Share on WhatsApp"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              const u = await ensureUrl();
              const text = `I scored ${score}/100 on a live AI mock interview with ${BRAND.name}. Can you beat it? ${u}`;
              window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
            } catch (err) {
              setNote(errorMessage(err));
            } finally {
              setBusy(false);
            }
          }}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-navy-900 disabled:opacity-60"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3a.5.5 0 0 0 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.2c0-.1-.2-.2-.5-.3Z" />
          </svg>
        </button>
      </div>
      {note ? <p className="text-center text-sm text-mist-300" role="status">{note}</p> : null}
    </div>
  );
}
