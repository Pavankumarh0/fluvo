"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { InlineError, SkeletonCard } from "@/components/ui/states";
import { PlanBadge, callsLeft, resetLabel, useNow } from "@/components/usage-limits";
import { REFERRAL } from "@/config/referral";
import { DEFAULT_WINDOW_HOURS, PLAN_LIMITS, SPRINT_OFFER } from "@/config/plans";
import { useApi } from "@/hooks/use-api";
import { api, errorMessage } from "@/lib/api-client";
import type { UsageStatus } from "@/lib/types";

const Check = ({ dark = false }: { dark?: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={dark ? "var(--color-navy-900)" : "var(--color-lime-400)"} strokeWidth="3" aria-label="Included">
    <path d="M5 12l5 5 9-10" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export function UpgradeView() {
  const usage = useApi<{ usage: UsageStatus }>("/api/usage");
  const u = usage.data?.usage ?? null;
  const now = useNow();
  const [busy, setBusy] = useState(false);
  const [joined, setJoined] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hours = u?.window.hours ?? DEFAULT_WINDOW_HOURS;
  const free = PLAN_LIMITS.free;
  const sprint = PLAN_LIMITS.sprint;
  const onList = joined || Boolean(u?.upgradeInterest);
  // Rendered only on the client (behind RequireAuth), so reading the URL here is safe.
  const [checkoutId] = useState(() => (typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("checkout")));
  const [returned, setReturned] = useState<"checking" | "paid" | "slow" | null>(checkoutId ? "checking" : null);
  const reloadUsage = usage.reload;

  // Back from Dodo (?checkout=<id>): wait for the verified webhook to grant the plan.
  useEffect(() => {
    const id = checkoutId;
    if (!id) return;
    let stopped = false;
    let tries = 0;
    const poll = async () => {
      if (stopped) return;
      tries += 1;
      try {
        const { status } = await api.get<{ status: string }>(`/api/upgrade/checkout?id=${encodeURIComponent(id)}`);
        if (status === "paid") {
          setReturned("paid");
          reloadUsage();
          window.history.replaceState(null, "", "/upgrade");
          return;
        }
      } catch {}
      if (tries >= 30) setReturned("slow");
      else setTimeout(poll, 3000);
    };
    void poll();
    return () => {
      stopped = true;
    };
  }, [checkoutId, reloadUsage]);

  async function checkout() {
    setBusy(true);
    setError(null);
    try {
      const { url } = await api.send<{ url: string }>("/api/upgrade/checkout", "POST", {});
      window.location.assign(url);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  const rows: { label: string; free: string | true; sprint: string | true }[] = [
    { label: `Practice calls every ${hours} hours`, free: String(free.window.sessions), sprint: String(sprint.window.sessions) },
    { label: "Practice calls per week", free: String(free.weeklySessions), sprint: String(sprint.weeklySessions) },
    { label: `Answers every ${hours} hours`, free: String(free.window.answers), sprint: String(sprint.window.answers) },
    { label: `Listen-aloud every ${hours} hours`, free: String(free.window.tts), sprint: String(sprint.window.tts) },
    { label: "Live interviewer with follow-ups", free: true, sprint: true },
    { label: "Scores, corrections and better answers", free: true, sprint: true },
  ];

  async function notify() {
    setBusy(true);
    setError(null);
    try {
      await api.send("/api/upgrade/interest", "POST", { plan: "sprint" });
      setJoined(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader back="/home" title="Upgrade" subtitle="More practice when your interview is close." />

      {returned ? (
        <div
          role="status"
          className={`rounded-2xl p-4 text-sm ring-1 ${
            returned === "paid" ? "bg-lime-400/10 text-lime-300 ring-lime-400/40" : "bg-navy-850 text-mist-100 ring-navy-600"
          }`}
        >
          {returned === "checking"
            ? "Confirming your payment… this usually takes a few seconds."
            : returned === "paid"
              ? "🎉 Payment received. Interview Sprint is active. Go practise!"
              : "We haven't received the payment confirmation yet. If you paid, your plan will switch on automatically within a few minutes. Refresh this page to check."}
        </div>
      ) : null}

      {/* Current plan */}
      <section aria-labelledby="now-h" className="ring-gradient rounded-[2rem] bg-navy-850 p-5">
        <h2 id="now-h" className="font-display text-sm font-bold uppercase tracking-widest text-mist-400">Your plan</h2>
        {u ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <PlanBadge plan={u.plan} />
                <span className="font-display text-lg font-bold text-white">{PLAN_LIMITS[u.plan].name}</span>
              </div>
              <p className="mt-1 text-sm text-mist-400">
                {callsLeft(u)} {callsLeft(u) === 1 ? "call" : "calls"} left now · {resetLabel(u.window.resetsAt, now, `window starts on your next call`)}
              </p>
              {u.planUntil ? (
                <p className="mt-1 text-sm text-lime-300">Sprint active until {new Date(u.planUntil).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</p>
              ) : null}
            </div>
            <Link href="/profile#usage-h" className="text-sm font-semibold text-lime-400 hover:underline">See usage →</Link>
          </div>
        ) : usage.error ? (
          <p className="mt-3 text-sm text-mist-400">{usage.error}</p>
        ) : (
          <SkeletonCard className="mt-3 h-16" />
        )}
      </section>

      {/* Plans */}
      <div className="grid gap-4 md:grid-cols-2">
        <section aria-labelledby="free-h" className="flex flex-col rounded-[2rem] bg-navy-850 p-6 ring-1 ring-navy-700">
          <div className="flex items-center justify-between">
            <h2 id="free-h" className="font-display text-xl font-bold text-white">Free</h2>
            {u?.plan === "free" ? <span className="rounded-full bg-navy-700 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-mist-100">Current</span> : null}
          </div>
          <p className="mt-4 flex items-baseline gap-1.5">
            <span className="font-display text-4xl font-extrabold text-white">₹0</span>
            <span className="text-sm text-mist-400">/ forever</span>
          </p>
          <ul className="mt-5 space-y-2.5 text-sm text-mist-100">
            {rows.map((r) => (
              <li key={r.label} className="flex items-center gap-2.5">
                {r.free === true ? <Check /> : <span className="w-[18px] text-center font-display font-bold text-lime-400">{r.free}</span>}
                <span>{r.label}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="sprint-h" className="relative flex flex-col overflow-hidden rounded-[2rem] bg-lime-400 p-6 text-navy-900">
          <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-white/30 blur-2xl" aria-hidden />
          <div className="relative flex items-center justify-between gap-3">
            <h2 id="sprint-h" className="font-display text-xl font-bold">{sprint.name}</h2>
            <span className="shrink-0 rounded-full bg-navy-900 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-lime-400">
              {u?.plan === "sprint" ? "Current" : "Most popular"}
            </span>
          </div>
          <p className="relative mt-4 flex items-baseline gap-1.5">
            <span className="font-display text-4xl font-extrabold">{SPRINT_OFFER.price}</span>
            <span className="text-sm text-navy-600">/ {SPRINT_OFFER.days} days · one-time</span>
          </p>
          <ul className="relative mt-5 flex-1 space-y-2.5 text-sm">
            {rows.map((r) => (
              <li key={r.label} className="flex items-center gap-2.5">
                {r.sprint === true ? <Check dark /> : <span className="w-[18px] text-center font-display font-extrabold">{r.sprint}</span>}
                <span>{r.label}</span>
              </li>
            ))}
          </ul>

          <div className="relative mt-6 space-y-2">
            {u?.plan === "sprint" ? (
              <>
                <p className="rounded-2xl bg-navy-900 px-4 py-3 text-center text-sm font-semibold text-lime-300">You&apos;re on Sprint. Go practise!</p>
                {u.paymentsLive ? (
                  <Button variant="secondary" size="md" className="w-full !bg-transparent !text-navy-900 !ring-navy-900/40" loading={busy} onClick={checkout}>
                    Add {SPRINT_OFFER.days} more days · {SPRINT_OFFER.price}
                  </Button>
                ) : null}
              </>
            ) : u?.paymentsLive ? (
              <Button variant="secondary" size="lg" className="w-full !bg-navy-900 !text-lime-300" loading={busy} disabled={returned === "checking"} onClick={checkout}>
                Get Sprint · {SPRINT_OFFER.price}
              </Button>
            ) : onList ? (
              <p role="status" className="rounded-2xl bg-navy-900 px-4 py-3 text-center text-sm font-semibold text-lime-300">
                ✓ You&apos;re on the list. We&apos;ll let you know in the app when Sprint opens.
              </p>
            ) : (
              <Button variant="secondary" size="lg" className="w-full !bg-navy-900 !text-lime-300" loading={busy} onClick={notify}>
                Notify me when Sprint opens
              </Button>
            )}
            <p className="text-center text-xs text-navy-600">
              {u?.paymentsLive
                ? "One-time payment via Dodo Payments (UPI and cards). No auto-renewal."
                : "Payments open soon. Nothing is charged today."}
            </p>
            {error ? <InlineError message={error} /> : null}
          </div>
        </section>
      </div>

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-[2rem] bg-navy-850 p-5 ring-1 ring-navy-700">
        <div>
          <h2 className="font-display text-base font-bold text-white">🎁 Want calls for free?</h2>
          <p className="mt-1 text-sm text-mist-400">Invite a friend: you get {REFERRAL.inviterBonus} bonus calls and they get {REFERRAL.friendBonus} when they finish their first call.</p>
        </div>
        <Link href="/profile" className="rounded-full bg-navy-800 px-4 py-2 text-sm font-semibold text-white ring-1 ring-navy-600 hover:bg-navy-700">
          Invite friends
        </Link>
      </section>

      <p className="text-center text-xs text-mist-500">
        Limits reset on a rolling {hours}-hour window that starts with your first call, plus a 7-day cap. Bonus calls are used when either runs out.
      </p>
    </div>
  );
}
