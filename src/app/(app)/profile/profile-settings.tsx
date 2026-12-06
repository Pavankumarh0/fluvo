"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { InviteCard } from "@/components/invite-card";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { InlineError, SkeletonCard } from "@/components/ui/states";
import { BRAND } from "@/config/brand";
import { DIFFICULTIES, EXPERIENCE_LEVELS, ROLES, type DifficultyId, type ExperienceId, type RoleId } from "@/config/options";
import { useApi } from "@/hooks/use-api";
import { errorMessage } from "@/lib/api-client";
import type { UsageStatus } from "@/lib/types";

const fieldClass =
  "w-full rounded-2xl border border-navy-600 bg-navy-850 px-4 py-3.5 text-white focus:border-lime-400 focus:outline-none";

function UsageMeter({ label, used, limit }: { label: string; used: number; limit: number }) {
  const pct = Math.min(100, (used / Math.max(1, limit)) * 100);
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span className="text-mist-100">{label}</span>
        <span className="text-mist-400">{Math.max(0, limit - used)} left</span>
      </div>
      <div className="h-1.5 rounded-full bg-navy-700" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={limit} aria-valuenow={used}>
        <div className="h-full rounded-full bg-lime-400" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function ProfileSettings() {
  const { profile, user, updateProfileData, signOut } = useAuth();
  const router = useRouter();
  const usage = useApi<{ usage: UsageStatus }>("/api/usage");
  const [name, setName] = useState(profile?.displayName ?? "");
  const [role, setRole] = useState<RoleId | "">(profile?.role ?? "");
  const [experience, setExperience] = useState<ExperienceId | "">(profile?.experience ?? "");
  const [difficulty, setDifficulty] = useState<DifficultyId | "">(profile?.difficulty ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(false), 2500);
    return () => clearTimeout(t);
  }, [saved]);

  const dirty =
    (name.trim() || null) !== (profile?.displayName ?? null) ||
    role !== (profile?.role ?? "") ||
    experience !== (profile?.experience ?? "") ||
    difficulty !== (profile?.difficulty ?? "");

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await updateProfileData({
        displayName: name.trim() || null,
        ...(role ? { role } : {}),
        ...(experience ? { experience } : {}),
        ...(difficulty ? { difficulty } : {}),
      });
      setSaved(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Profile & settings" />

      <section className="flex items-center gap-4 rounded-[var(--radius-card)] border border-navy-700 bg-navy-850 p-5">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-lime-400 font-display text-xl font-extrabold text-navy-900" aria-hidden>
          {(name || user?.email || "?").slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-bold text-white">{profile?.displayName || "Your profile"}</p>
          <p className="truncate text-sm text-mist-400">{user?.email}</p>
        </div>
      </section>

      <section aria-labelledby="prefs-h" className="space-y-4">
        <h2 id="prefs-h" className="font-display text-sm font-bold uppercase tracking-widest text-mist-400">Practice preferences</h2>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-mist-100">Name</span>
          <input className={fieldClass} value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="given-name" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-mist-100">Target role</span>
          <select className={fieldClass} value={role} onChange={(e) => setRole(e.target.value as RoleId)}>
            {ROLES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-mist-100">Experience</span>
          <select className={fieldClass} value={experience} onChange={(e) => setExperience(e.target.value as ExperienceId)}>
            {EXPERIENCE_LEVELS.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-mist-100">Main speaking difficulty</span>
          <select className={fieldClass} value={difficulty} onChange={(e) => setDifficulty(e.target.value as DifficultyId)}>
            {DIFFICULTIES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
          </select>
        </label>
        <InlineError message={error} />
        <Button className="w-full" size="lg" onClick={save} loading={saving} disabled={!dirty}>
          {saved ? "Saved ✓" : "Save changes"}
        </Button>
      </section>

      <section aria-labelledby="usage-h" className="space-y-4 rounded-[var(--radius-card)] border border-navy-700 bg-navy-850 p-5">
        <h2 id="usage-h" className="font-display text-sm font-bold uppercase tracking-widest text-mist-400">Today&apos;s practice allowance</h2>
        {usage.data ? (
          <>
            <UsageMeter label="Practice sessions" used={usage.data.usage.used.sessions} limit={usage.data.usage.limits.sessions} />
            <UsageMeter label="Answers" used={usage.data.usage.used.answers} limit={usage.data.usage.limits.answers} />
            <UsageMeter label="Listen-aloud" used={usage.data.usage.used.tts} limit={usage.data.usage.limits.tts} />
            {usage.data.usage.bonusSessions > 0 ? (
              <p className="rounded-2xl bg-lime-400/10 px-3 py-2 text-sm text-lime-300">
                🎁 {usage.data.usage.bonusSessions} bonus {usage.data.usage.bonusSessions === 1 ? "call" : "calls"} saved. Used after today&apos;s free calls run out.
              </p>
            ) : null}
            <p className="text-xs text-mist-500">Resets daily at 00:00 UTC.</p>
          </>
        ) : usage.error ? (
          <p className="text-sm text-mist-400">{usage.error}</p>
        ) : (
          <SkeletonCard className="h-24" />
        )}
      </section>

      <InviteCard />

      <section className="rounded-[var(--radius-card)] border border-navy-700 bg-navy-850 p-5 text-sm text-mist-300">
        <h2 className="mb-2 font-display text-sm font-bold uppercase tracking-widest text-mist-400">Privacy</h2>
        <p>Your recordings and transcripts are private to your account. Recordings are never public and are only played back to you when you sign in.</p>
      </section>

      <Button
        variant="danger"
        size="lg"
        className="w-full"
        onClick={async () => {
          await signOut();
          router.replace("/welcome");
        }}
      >
        Sign out
      </Button>

      <div className="flex flex-col items-center gap-1 pb-4 pt-2 text-xs text-mist-500">
        <Logo size={18} />
        <span>{BRAND.tagline}</span>
      </div>
    </div>
  );
}
