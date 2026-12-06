"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { RolePicker } from "@/components/role-picker";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { InlineError } from "@/components/ui/states";
import { LimitNotice, isLimitError } from "@/components/usage-limits";
import { INTERVIEW_TYPES, QUESTION_COUNTS, type InterviewTypeId, type QuestionCount, type RoleId } from "@/config/options";
import { api, errorMessage } from "@/lib/api-client";
import type { SessionDetail } from "@/lib/types";

export function PracticeSetup({ initialType, initialCount }: { initialType?: string; initialCount?: string }) {
  const { profile } = useAuth();
  const router = useRouter();
  const [role, setRole] = useState<RoleId | null>(profile?.role ?? null);
  // Prefilled from the dashboard recommendation (?type=&count=), validated against the allowed options.
  const [type, setType] = useState<InterviewTypeId>(INTERVIEW_TYPES.find((x) => x.id === initialType)?.id ?? "hr");
  const [count, setCount] = useState<QuestionCount>(QUESTION_COUNTS.find((n) => String(n) === initialCount) ?? 3);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [limited, setLimited] = useState(false);


  async function start() {
    if (!role) return;
    setCreating(true);
    setError(null);
    setLimited(false);
    try {
      const { session } = await api.send<{ session: SessionDetail }>("/api/sessions", "POST", {
        role,
        interviewType: type,
        questionCount: count,
      });
      router.push(`/practice/${session.id}`);
    } catch (err) {
      setError(errorMessage(err));
      setLimited(isLimitError(err));
      setCreating(false);
    }
  }

  return (
    <div>
      <PageHeader back="/home" title="Set up your interview" subtitle="Short and focused. You can retry any answer." />

      <section aria-labelledby="role-h" className="mb-8">
        <h2 id="role-h" className="mb-3 font-display text-sm font-bold uppercase tracking-widest text-mist-400">Target role</h2>
        <RolePicker value={role} onChange={setRole} />
      </section>

      <section aria-labelledby="type-h" className="mb-8">
        <h2 id="type-h" className="mb-3 font-display text-sm font-bold uppercase tracking-widest text-mist-400">Interview type</h2>
        <div role="radiogroup" aria-labelledby="type-h" className="grid gap-3">
          {INTERVIEW_TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={type === t.id}
              onClick={() => setType(t.id)}
              className={`rounded-2xl border px-5 py-4 text-left transition ${
                type === t.id ? "border-lime-400 bg-lime-400/10" : "border-navy-600 bg-navy-850 hover:border-navy-500"
              }`}
            >
              <span className="block font-display font-semibold text-white">{t.label}</span>
              <span className="block text-sm text-mist-400">{t.blurb}</span>
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="count-h" className="mb-8">
        <h2 id="count-h" className="mb-3 font-display text-sm font-bold uppercase tracking-widest text-mist-400">Questions</h2>
        <div role="radiogroup" aria-labelledby="count-h" className="grid grid-cols-2 gap-3">
          {QUESTION_COUNTS.map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={count === n}
              onClick={() => setCount(n)}
              className={`rounded-2xl border px-5 py-4 text-left transition ${
                count === n ? "border-lime-400 bg-lime-400 text-navy-900" : "border-navy-600 bg-navy-850 text-white hover:border-navy-500"
              }`}
            >
              <span className="block font-display text-2xl font-extrabold">{n}</span>
              <span className={`text-sm ${count === n ? "text-navy-900/70" : "text-mist-400"}`}>~{n * 2} minutes</span>
            </button>
          ))}
        </div>
      </section>

      <div className="space-y-3">
        {limited && error ? <LimitNotice message={error} /> : <InlineError message={error} />}
        <Button size="lg" className="w-full" disabled={!role} loading={creating} onClick={start}>
          {creating ? "Preparing questions" : "Start interview"} <span aria-hidden>→</span>
        </Button>
      </div>
    </div>
  );
}
