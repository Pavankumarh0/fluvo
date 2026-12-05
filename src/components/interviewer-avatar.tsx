"use client";

import { INTERVIEWER } from "@/config/interviewer";

export type InterviewerMood = "idle" | "speaking" | "listening" | "thinking";

const SKIN = "#C98E6B";
const SKIN_SHADE = "#B07655";
const HAIR = "#1B1416";
const LIP = "#7A3434";
const LIME = "#C7FF26";
const BLAZER = "#1E2A6B";

/**
 * Illustrated interviewer (not a photo or video avatar). Lip movement follows
 * the real output level of her voice; rings react to the candidate's mic
 * level while she listens. Decorative — state is announced in text elsewhere.
 */
export function InterviewerAvatar({
  mood,
  voiceLevel = 0,
  micLevel = 0,
  size = 220,
}: {
  mood: InterviewerMood;
  voiceLevel?: number;
  micLevel?: number;
  size?: number;
}) {
  const talking = mood === "speaking";
  const mouthOpen = talking ? 1.2 + Math.min(1, voiceLevel) * 7 : 0;
  const ring = mood === "speaking" ? voiceLevel : mood === "listening" ? micLevel : 0;

  return (
    <div className="relative mx-auto" style={{ width: size, height: size }} aria-hidden>
      {/* Reactive rings */}
      <span
        className={`absolute inset-0 rounded-full transition-transform duration-100 ${
          mood === "listening" ? "bg-white/10" : "bg-lime-400/15"
        }`}
        style={{ transform: `scale(${1 + ring * 0.12})` }}
      />
      {mood === "speaking" || mood === "listening" ? (
        <span
          className={`absolute inset-0 rounded-full animate-pulse-ring ${mood === "listening" ? "bg-white/15" : "bg-lime-400/25"}`}
        />
      ) : null}

      <svg viewBox="0 0 200 200" className="relative h-full w-full drop-shadow-[0_18px_40px_rgb(0_0_0/0.35)]">
        <defs>
          <clipPath id="iv-clip">
            <circle cx="100" cy="100" r="92" />
          </clipPath>
        </defs>
        <circle cx="100" cy="100" r="92" fill="#141B45" />
        <g clipPath="url(#iv-clip)">
          {/* subtle brand grid */}
          <g stroke={LIME} strokeOpacity="0.06" strokeWidth="1">
            {[40, 80, 120, 160].map((p) => (
              <path key={p} d={`M${p} 0V200M0 ${p}H200`} />
            ))}
          </g>
          {/* hair (back) */}
          <path d="M46 96C42 140 50 166 70 178L78 120Z" fill={HAIR} />
          <path d="M154 96C158 140 150 166 130 178L122 120Z" fill={HAIR} />
          <ellipse cx="100" cy="88" rx="53" ry="58" fill={HAIR} />
          {/* shoulders, blazer and lime top */}
          <path d="M26 204C30 156 66 136 100 136C134 136 170 156 174 204Z" fill={BLAZER} />
          <path d="M84 137L100 172L116 137Z" fill={LIME} />
          <path d="M78 140L100 182L84 137Z M122 140L100 182L116 137Z" fill="#26347F" />
          {/* neck */}
          <rect x="88" y="112" width="24" height="28" rx="9" fill={SKIN_SHADE} />
          {/* face */}
          <ellipse cx="100" cy="93" rx="36" ry="42" fill={SKIN} />
          {/* earrings */}
          <circle cx="64.5" cy="106" r="3.2" fill={LIME} />
          <circle cx="135.5" cy="106" r="3.2" fill={LIME} />
          {/* fringe */}
          <path d="M62 86C63 54 90 40 112 45C133 50 141 66 139 88C126 70 105 62 82 70C73 74 66 80 62 86Z" fill={HAIR} />
          {/* brows */}
          <path
            d={mood === "thinking" ? "M78 80Q86 75 94 79M106 78Q114 74 122 79" : "M78 82Q86 78 94 81M106 81Q114 78 122 82"}
            stroke={HAIR}
            strokeWidth="2.6"
            strokeLinecap="round"
            fill="none"
          />
          {/* eyes (blink) */}
          <g className="iv-blink" fill={HAIR}>
            <ellipse cx="86" cy={mood === "thinking" ? 92 : 94} rx="3.8" ry="4.4" />
            <ellipse cx="114" cy={mood === "thinking" ? 92 : 94} rx="3.8" ry="4.4" />
          </g>
          {/* nose */}
          <path d="M100 99Q97 107 101 109" stroke={SKIN_SHADE} strokeWidth="2.2" strokeLinecap="round" fill="none" />
          {/* mouth */}
          {talking ? (
            <ellipse cx="100" cy="118" rx={7.5 + mouthOpen * 0.25} ry={mouthOpen} fill={LIP} />
          ) : mood === "thinking" ? (
            <path d="M93 118Q100 120 107 117" stroke={LIP} strokeWidth="3" strokeLinecap="round" fill="none" />
          ) : (
            <path d="M89 115Q100 124 111 115" stroke={LIP} strokeWidth="3" strokeLinecap="round" fill="none" />
          )}
          {/* cheeks when listening (attentive, warm) */}
          {mood === "listening" ? (
            <g fill="#E0866E" opacity="0.35">
              <circle cx="78" cy="108" r="5" />
              <circle cx="122" cy="108" r="5" />
            </g>
          ) : null}
        </g>
        <circle cx="100" cy="100" r="92" fill="none" stroke={LIME} strokeOpacity={mood === "speaking" ? 0.9 : 0.25} strokeWidth="2.5" />
      </svg>
    </div>
  );
}

export function InterviewerNameplate({ status }: { status: string }) {
  return (
    <div className="mt-4 text-center">
      <p className="font-display text-lg font-bold text-white">
        {INTERVIEWER.name} <span className="font-normal text-mist-400">· {INTERVIEWER.title}</span>
      </p>
      <p className="mt-0.5 text-sm font-semibold text-lime-400" aria-live="polite">{status}</p>
    </div>
  );
}
