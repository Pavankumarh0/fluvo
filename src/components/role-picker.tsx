"use client";

import { ROLES, type RoleId } from "@/config/options";

const CARD_STYLES = [
  "bg-lime-400 text-navy-900",
  "bg-white text-navy-900",
  "bg-periwinkle text-navy-900",
  "bg-sky text-navy-900",
  "bg-mist-100 text-navy-900",
];

const GLYPHS: Record<RoleId, React.ReactNode> = {
  customer_support: <path d="M5 13v-1a7 7 0 0 1 14 0v1M5 13h2.5v5H5a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1zm14 0h-2.5v5H19a1 1 0 0 0 1-1v-3a1 1 0 0 0-1-1zM16.5 18c0 1.5-1.5 2.5-4.5 2.5" />,
  sales: <path d="M4 17l5-5 4 3 7-8M15 7h5v5" />,
  bpo: <path d="M6.5 4h3l1.5 4-2 1.5a10 10 0 0 0 5.5 5.5L16 13l4 1.5v3A2 2 0 0 1 18 19.5 15.5 15.5 0 0 1 4.5 6 2 2 0 0 1 6.5 4z" />,
  it_fresher: <path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14" />,
  graduate: <path d="M2.5 9.5 12 5l9.5 4.5L12 14zM6.5 11.5V16c0 1.2 2.5 2.5 5.5 2.5s5.5-1.3 5.5-2.5v-4.5M21.5 9.5V15" />,
};

/** Stacked, slightly overlapping role cards (radio group). */
export function RolePicker({ value, onChange }: { value: RoleId | null; onChange: (id: RoleId) => void }) {
  return (
    <div role="radiogroup" aria-label="Target job role" className="flex flex-col">
      {ROLES.map((r, idx) => {
        const selected = value === r.id;
        return (
          <button
            key={r.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(r.id)}
            className={`group relative flex items-center gap-4 rounded-[1.6rem] px-5 py-5 text-left shadow-[0_-12px_24px_-12px_rgb(0_0_0/0.5)] transition-all duration-300 ${
              CARD_STYLES[idx % CARD_STYLES.length]
            } ${idx > 0 ? "-mt-3" : ""} ${
              selected ? "z-10 -translate-y-1 scale-[1.02] ring-4 ring-lime-400 ring-offset-2 ring-offset-navy-900" : "hover:-translate-y-0.5"
            }`}
            style={{ zIndex: selected ? 10 : idx }}
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-navy-900 text-lime-400">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                {GLYPHS[r.id]}
              </svg>
            </span>
            <span className="flex-1">
              <span className="block font-display text-lg font-bold leading-tight">{r.label}</span>
              <span className="mt-0.5 block text-sm opacity-70">{r.blurb}</span>
            </span>
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full border-2 border-navy-900 transition ${selected ? "bg-navy-900 text-lime-400" : "opacity-40"}`}
              aria-hidden
            >
              {selected ? "✓" : ""}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Simple pill option list (radio group) for short choices. */
export function OptionList<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { id: T; label: string; hint?: string }[];
  value: T | null;
  onChange: (id: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="space-y-3">
      {options.map((o) => {
        const selected = value === o.id;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.id)}
            className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-5 py-4 text-left transition ${
              selected ? "border-lime-400 bg-lime-400/10" : "border-navy-600 bg-navy-850 hover:border-navy-500"
            }`}
          >
            <span>
              <span className="block font-display font-semibold text-white">{o.label}</span>
              {o.hint && selected ? <span className="mt-1 block text-sm text-lime-300">{o.hint}</span> : null}
            </span>
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${selected ? "border-lime-400 bg-lime-400 text-navy-900" : "border-navy-500"}`}
              aria-hidden
            >
              {selected ? <span className="text-xs font-bold">✓</span> : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}
