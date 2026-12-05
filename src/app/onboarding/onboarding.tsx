"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { OptionList, RolePicker } from "@/components/role-picker";
import { Button } from "@/components/ui/button";
import { InlineError } from "@/components/ui/states";
import { DIFFICULTIES, EXPERIENCE_LEVELS, type DifficultyId, type ExperienceId, type RoleId } from "@/config/options";
import { errorMessage } from "@/lib/api-client";

export function Onboarding() {
  const { profile, user, updateProfileData } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [role, setRole] = useState<RoleId | null>(profile?.role ?? null);
  const [experience, setExperience] = useState<ExperienceId | null>(profile?.experience ?? null);
  const [difficulty, setDifficulty] = useState<DifficultyId | null>(profile?.difficulty ?? null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const firstName = (profile?.displayName ?? user?.displayName ?? "").split(" ")[0];
  const steps = [
    {
      title: <>What job are you preparing for?</>,
      subtitle: firstName ? `Nice to meet you, ${firstName}. Pick the role closest to your goal.` : "Pick the role closest to your goal.",
      valid: role !== null,
      body: <RolePicker value={role} onChange={setRole} />,
    },
    {
      title: <>How much work experience do you have?</>,
      subtitle: "We'll pitch the questions and feedback at the right level.",
      valid: experience !== null,
      body: <OptionList label="Experience level" options={EXPERIENCE_LEVELS} value={experience} onChange={setExperience} />,
    },
    {
      title: <>What&apos;s hardest for you when speaking?</>,
      subtitle: "Be honest — this shapes the tips you'll get.",
      valid: difficulty !== null,
      body: <OptionList label="Main speaking difficulty" options={DIFFICULTIES} value={difficulty} onChange={setDifficulty} />,
    },
  ];
  const current = steps[step];
  const last = step === steps.length - 1;

  async function next() {
    if (!current.valid) return;
    if (!last) return setStep(step + 1);
    setSaving(true);
    setError(null);
    try {
      await updateProfileData({ role, experience, difficulty, onboarded: true });
      router.replace("/home");
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pb-8 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <div className="flex items-center gap-3">
        {step > 0 ? (
          <button
            type="button"
            onClick={() => setStep(step - 1)}
            aria-label="Previous question"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-navy-900"
          >
            ←
          </button>
        ) : null}
        <div className="flex flex-1 gap-2" aria-label={`Question ${step + 1} of ${steps.length}`}>
          {steps.map((_, i) => (
            <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-navy-700">
              <span className="block h-full bg-lime-400 transition-all duration-500" style={{ width: i <= step ? "100%" : "0%" }} />
            </span>
          ))}
        </div>
        <span className="text-sm font-semibold text-mist-400">
          {step + 1}/{steps.length}
        </span>
      </div>

      <div key={step} className="mt-8 flex-1 animate-fade-up">
        <h1 className="font-display text-[2.1rem] font-extrabold leading-[1.1] tracking-tight text-white text-balance">{current.title}</h1>
        <p className="mb-7 mt-3 text-mist-400">{current.subtitle}</p>
        {current.body}
      </div>

      <div className="sticky bottom-0 -mx-6 mt-8 space-y-3 bg-gradient-to-t from-navy-900 via-navy-900 to-transparent px-6 pb-2 pt-6">
        <InlineError message={error} />
        <Button size="lg" className="w-full" onClick={next} disabled={!current.valid} loading={saving}>
          {last ? "Start practising" : "Continue"} <span aria-hidden>→</span>
        </Button>
      </div>
    </main>
  );
}
