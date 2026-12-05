/**
 * Custom geometric illustrations for onboarding. They share the logo's
 * construction-line language: thin guides, a 14° lean and lime highlights.
 */

const LIME = "var(--color-lime-400)";
const NAVY = "var(--color-navy-900)";
const LINE = "rgb(199 255 38 / 0.22)";

function Guides() {
  return (
    <g stroke={LINE} strokeWidth="0.8" fill="none">
      <circle cx="160" cy="150" r="118" />
      <circle cx="160" cy="150" r="82" strokeDasharray="3 5" />
      <path d="M20 248 L300 48" />
      <path d="M40 40 L290 270" />
      <path d="M0 150 H320" />
      <path d="M160 10 V300" />
    </g>
  );
}

/** Slide 1: speaking — microphone with speech bubbles and a waveform. */
export function SpeakIllustration({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 300" className={className} role="img" aria-label="A microphone surrounded by speech bubbles">
      <Guides />
      {/* mic body */}
      <g transform="translate(160 150) skewX(-8)">
        <rect x="-34" y="-92" width="68" height="120" rx="34" fill={LIME} />
        <g stroke={NAVY} strokeWidth="4" strokeLinecap="round" opacity="0.85">
          <path d="M-16 -56 H16" />
          <path d="M-16 -40 H16" />
          <path d="M-16 -24 H16" />
        </g>
        <path d="M-54 0 a54 54 0 0 0 108 0" stroke="white" strokeWidth="7" fill="none" strokeLinecap="round" />
        <path d="M0 54 V82 M-26 84 H26" stroke="white" strokeWidth="7" strokeLinecap="round" />
      </g>
      {/* bubble left */}
      <g className="animate-fade-up" style={{ animationDelay: "120ms" }}>
        <path d="M28 70 h86 a14 14 0 0 1 14 14 v28 a14 14 0 0 1 -14 14 h-56 l-18 16 v-16 h-12 a14 14 0 0 1 -14 -14 v-28 a14 14 0 0 1 14 -14z" fill="white" />
        <g stroke={NAVY} strokeWidth="5" strokeLinecap="round">
          <path d="M48 98 v0" />
          <path d="M62 90 v16" />
          <path d="M76 84 v28" />
          <path d="M90 92 v12" />
          <path d="M104 96 v4" />
        </g>
      </g>
      {/* bubble right */}
      <g className="animate-fade-up" style={{ animationDelay: "260ms" }}>
        <path d="M210 186 h80 a12 12 0 0 1 12 12 v26 a12 12 0 0 1 -12 12 h-10 v14 l-16 -14 h-54 a12 12 0 0 1 -12 -12 v-26 a12 12 0 0 1 12 -12z" fill="var(--color-periwinkle)" />
        <path d="M222 205 h62 M222 218 h40" stroke={NAVY} strokeWidth="5" strokeLinecap="round" />
      </g>
      {/* sparks */}
      <path d="M256 70 l6 -18 l6 18 l18 6 l-18 6 l-6 18 l-6 -18 l-18 -6z" fill={LIME} />
      <path d="M54 210 l4 -10 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4z" fill="white" opacity="0.8" />
    </svg>
  );
}

/** Slide 2: real questions — stacked, leaning question cards. */
export function QuestionsIllustration({ className = "" }: { className?: string }) {
  const card = (y: number, fill: string, rotate: number, label: string, textFill: string) => (
    <g transform={`translate(160 ${y}) rotate(${rotate})`}>
      <rect x="-118" y="-38" width="236" height="76" rx="20" fill={fill} />
      <text x="-96" y="-6" fontFamily="var(--font-sora)" fontWeight="700" fontSize="18" fill={textFill}>
        {label}
      </text>
      <rect x="-96" y="10" width="120" height="8" rx="4" fill={textFill} opacity="0.35" />
      <circle cx="88" cy="0" r="18" fill={NAVY} opacity={fill === NAVY ? 0 : 0.9} />
      <text x="82" y="7" fontFamily="var(--font-sora)" fontWeight="800" fontSize="20" fill={LIME}>
        ?
      </text>
    </g>
  );
  return (
    <svg viewBox="0 0 320 300" className={className} role="img" aria-label="A stack of interview question cards">
      <Guides />
      {card(78, "var(--color-periwinkle)", -8, "Why this role?", NAVY)}
      {card(150, "white", 3, "About yourself?", NAVY)}
      {card(222, LIME, -4, "Your strengths?", NAVY)}
    </svg>
  );
}

/** Slide 3: feedback — score ring with rising bars. */
export function FeedbackIllustration({ className = "" }: { className?: string }) {
  const r = 58;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 320 300" className={className} role="img" aria-label="A rising score with feedback bars">
      <Guides />
      <g transform="translate(118 140)">
        <circle r={r} fill="none" stroke="var(--color-navy-700)" strokeWidth="16" />
        <circle
          r={r}
          fill="none"
          stroke={LIME}
          strokeWidth="16"
          strokeLinecap="round"
          strokeDasharray={`${c * 0.82} ${c}`}
          transform="rotate(-90)"
          className="animate-draw"
          style={{ strokeDashoffset: 0 }}
        />
        <text textAnchor="middle" y="12" fontFamily="var(--font-sora)" fontWeight="800" fontSize="38" fill="white">
          82
        </text>
      </g>
      <g transform="translate(206 92) skewX(-10)">
        {[
          [0, 70, "white"],
          [28, 100, "var(--color-periwinkle)"],
          [56, 130, LIME],
        ].map(([x, h, fill]) => (
          <rect key={String(x)} x={Number(x)} y={140 - Number(h)} width="20" height={Number(h)} rx="6" fill={String(fill)} />
        ))}
      </g>
      <g transform="translate(70 236)">
        <rect width="190" height="40" rx="20" fill="white" />
        <path d="M18 20 l8 8 l14 -16" stroke={NAVY} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="52" y="16" width="118" height="8" rx="4" fill={NAVY} opacity="0.35" />
      </g>
    </svg>
  );
}
