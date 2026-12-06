import { BRAND } from "@/config/brand";

/** Geometric B monogram with a speech-bubble tail (same geometry as scripts/generate-brand.mjs). Uses even-odd fill. */
export const MARK_PATHS = [
  "M27.75 7L53.75 7L58.25 13L55.25 25L50.25 29L55.25 33L50.75 51L43.25 57L5.25 57L18.25 45ZM34.75 15L48.75 15L46.25 25L32.25 25ZM30.25 33L46.25 33L42.25 49L26.25 49Z",
];

export function LogoMark({
  size = 32,
  color = "var(--color-lime-400)",
  className,
  title,
}: {
  size?: number;
  color?: string;
  className?: string;
  title?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {MARK_PATHS.map((d) => (
        <path key={d} d={d} fill={color} fillRule="evenodd" />
      ))}
    </svg>
  );
}

/** Mark + configurable product name. */
export function Logo({ size = 28, light = false }: { size?: number; light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark size={size} color={light ? "var(--color-navy-900)" : undefined} />
      <span
        className={`font-display text-[1.05em] font-extrabold uppercase italic tracking-tight ${light ? "text-navy-900" : "text-white"}`}
        style={{ fontSize: size * 0.72 }}
      >
        {BRAND.name}
      </span>
    </span>
  );
}
