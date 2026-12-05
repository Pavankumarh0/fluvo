export function scoreTone(score: number): string {
  if (score >= 75) return "var(--color-lime-400)";
  if (score >= 50) return "var(--color-sky)";
  return "var(--color-coral)";
}

export function scoreWord(score: number): string {
  if (score >= 85) return "Excellent";
  if (score >= 70) return "Strong";
  if (score >= 55) return "Good start";
  if (score >= 40) return "Getting there";
  return "Keep practising";
}

/** Circular 0–100 score. */
export function ScoreRing({ score, size = 120, label = "Overall" }: { score: number; size?: number; label?: string }) {
  const r = 44;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, score)) / 100;
  return (
    <div className="relative inline-flex" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-navy-700)" strokeWidth="8" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={scoreTone(score)}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`}
          className="transition-[stroke-dasharray] duration-1000"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center" role="img" aria-label={`${label} score ${score} out of 100`}>
        <span className="font-display text-3xl font-extrabold text-white" style={{ fontSize: size * 0.27 }}>
          {score}
        </span>
        <span className="text-[11px] uppercase tracking-wider text-mist-400">{label}</span>
      </div>
    </div>
  );
}

/** Horizontal 0–10 dimension bar with optional delta vs a previous attempt. */
export function ScoreBar({ label, value, previous }: { label: string; value: number; previous?: number | null }) {
  const delta = previous == null ? null : value - previous;
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between text-sm">
        <span className="text-mist-100">{label}</span>
        <span className="font-display font-semibold text-white">
          {value}
          <span className="text-mist-500">/10</span>
          {delta != null && delta !== 0 ? (
            <span className={`ml-2 text-xs ${delta > 0 ? "text-lime-400" : "text-coral"}`}>
              {delta > 0 ? `▲ ${delta}` : `▼ ${Math.abs(delta)}`}
            </span>
          ) : null}
        </span>
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-navy-700"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={10}
        aria-valuenow={value}
      >
        <div
          className="h-full rounded-full transition-[width] duration-700"
          style={{ width: `${value * 10}%`, background: scoreTone(value * 10) }}
        />
      </div>
    </div>
  );
}
