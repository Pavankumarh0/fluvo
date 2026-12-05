import { BRAND } from "@/config/brand";

/** Geometric F monogram (same geometry as scripts/generate-brand.mjs). */
export const MARK_PATHS = [
  "M21.25 7H55.25L50.75 17H28.75L22.25 43L8.75 57Z",
  "M30 24H46.25L42.2 33H27.75Z",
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
        <path key={d} d={d} fill={color} />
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
