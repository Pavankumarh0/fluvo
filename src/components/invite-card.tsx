"use client";

import { useState } from "react";
import { BRAND } from "@/config/brand";
import { REFERRAL } from "@/config/referral";
import { useApi } from "@/hooks/use-api";
import { SkeletonCard } from "@/components/ui/states";

interface ReferralSummary {
  code: string;
  joined: number;
  rewarded: number;
  bonusSessions: number;
}

export function inviteLink(code: string): string {
  return `${window.location.origin}/?ref=${code}`;
}

/** Invite friends: both get bonus practice calls once the friend finishes a first call. */
export function InviteCard({ compact = false }: { compact?: boolean }) {
  const { data, loading, error } = useApi<{ referral: ReferralSummary }>("/api/referrals");
  const [copied, setCopied] = useState(false);
  const r = data?.referral;

  if (loading && !r) return <SkeletonCard className="h-40" />;
  if (error || !r) return null;

  const link = inviteLink(r.code);
  const message = `I've been practising interviews out loud with ${BRAND.name}, an AI interviewer that talks like a real call. Try it free with my link and we both get bonus practice calls: ${link}`;

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: BRAND.name, text: message });
        return;
      } catch {
        /* cancelled: fall through to copy */
      }
    }
    await copy();
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked */
    }
  }

  return (
    <section aria-labelledby="invite" className="rounded-[2rem] bg-navy-850 p-5 ring-1 ring-navy-700">
      <div className="flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-lime-400/15 text-2xl" aria-hidden>🎁</span>
        <div className="min-w-0 flex-1">
          <h2 id="invite" className="font-display text-lg font-bold text-white">Invite friends, get free calls</h2>
          <p className="mt-1 text-sm leading-snug text-mist-300">
            When a friend joins with your link and finishes their first practice call, you get{" "}
            <strong className="text-white">{REFERRAL.inviterBonus} bonus calls</strong> and they get{" "}
            <strong className="text-white">{REFERRAL.friendBonus}</strong>.
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-2xl bg-navy-900 p-1.5 pl-4 ring-1 ring-navy-700">
        <span className="min-w-0 flex-1 truncate text-sm text-mist-300" title={link}>{link.replace(/^https?:\/\//, "")}</span>
        <button
          type="button"
          onClick={() => void copy()}
          className="h-9 rounded-xl bg-navy-700 px-3 text-sm font-semibold text-white hover:bg-navy-600"
        >
          {copied ? "Copied ✓" : "Copy"}
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-11 items-center justify-center rounded-2xl bg-[#25D366] text-sm font-bold text-navy-900 hover:brightness-105"
        >
          WhatsApp
        </a>
        <button
          type="button"
          onClick={() => void share()}
          className="h-11 rounded-2xl bg-lime-400 text-sm font-bold text-navy-900 hover:bg-lime-300"
        >
          Share link
        </button>
      </div>

      {compact ? null : (
        <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-navy-900 p-3">
            <dt className="text-[11px] text-mist-400">Joined</dt>
            <dd className="font-display text-xl font-extrabold text-white">{r.joined}</dd>
          </div>
          <div className="rounded-2xl bg-navy-900 p-3">
            <dt className="text-[11px] text-mist-400">Rewarded</dt>
            <dd className="font-display text-xl font-extrabold text-white">{r.rewarded}</dd>
          </div>
          <div className="rounded-2xl bg-navy-900 p-3">
            <dt className="text-[11px] text-mist-400">Bonus calls</dt>
            <dd className="font-display text-xl font-extrabold text-lime-400">{r.bonusSessions}</dd>
          </div>
        </dl>
      )}
    </section>
  );
}
