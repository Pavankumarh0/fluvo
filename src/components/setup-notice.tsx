import { missingClientConfig } from "@/lib/firebase/client";
import { LogoMark } from "./brand/logo";

/** Shown instead of auth screens when Firebase client config is missing. */
export function SetupNotice() {
  const missing = missingClientConfig();
  return (
    <div className="rounded-[var(--radius-card)] border border-warning/30 bg-warning/5 p-6" role="alert">
      <div className="mb-3 flex items-center gap-2">
        <LogoMark size={22} />
        <p className="font-display font-semibold text-white">Setup needed</p>
      </div>
      <p className="text-sm text-mist-300">
        Sign-in needs Firebase configuration. Add these values to <code className="text-lime-400">.env.local</code> and
        restart the dev server:
      </p>
      <ul className="mt-3 space-y-1 font-mono text-xs text-mist-100">
        {missing.map((m) => (
          <li key={m}>• {m}</li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-mist-400">See README.md → “Configure environment”.</p>
    </div>
  );
}
