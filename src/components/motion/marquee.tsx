import type { ReactNode } from "react";

/** Infinite horizontal marquee. Content is rendered twice; the copy is hidden from assistive tech. */
export function Marquee({
  children,
  reverse = false,
  seconds = 60,
  className = "",
}: {
  children: ReactNode;
  reverse?: boolean;
  seconds?: number;
  className?: string;
}) {
  return (
    <div className={`marquee overflow-hidden ${className}`}>
      <div className="marquee-track gap-3" data-reverse={reverse ? "" : undefined} style={{ ["--marquee-duration" as string]: `${seconds}s` }}>
        <div className="flex shrink-0 gap-3">{children}</div>
        <div className="flex shrink-0 gap-3" aria-hidden>
          {children}
        </div>
      </div>
    </div>
  );
}
