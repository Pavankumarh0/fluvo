import { ImageResponse } from "next/og";
import { MARK_PATHS } from "@/components/brand/logo";
import { BRAND } from "@/config/brand";

export const OG_SIZE = { width: 1200, height: 630 };

/** Branded 1200×630 social card (flexbox only, system font). */
export function ogCard({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle: string }) {
  const { navy, lime } = BRAND.colors;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: navy,
          backgroundImage: `linear-gradient(rgba(199,255,38,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(199,255,38,0.06) 1px, transparent 1px)`,
          backgroundSize: "48px 48px",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <svg width="56" height="56" viewBox="0 0 64 64">
            {MARK_PATHS.map((d) => (
              <path key={d} d={d} fill={lime} />
            ))}
          </svg>
          <div style={{ fontSize: 40, fontWeight: 800, fontStyle: "italic", letterSpacing: -1 }}>{BRAND.name.toUpperCase()}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", fontSize: 26, fontWeight: 700, color: lime, textTransform: "uppercase", letterSpacing: 3 }}>
            {eyebrow}
          </div>
          <div style={{ display: "flex", fontSize: 72, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2, maxWidth: 1000 }}>
            {title}
          </div>
          <div style={{ display: "flex", fontSize: 30, color: "#B6BBD6", maxWidth: 950, lineHeight: 1.35 }}>{subtitle}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{ display: "flex", background: lime, color: navy, fontSize: 28, fontWeight: 800, padding: "14px 28px", borderRadius: 999 }}
          >
            Start practising free
          </div>
          <div style={{ display: "flex", fontSize: 26, color: "#8D93B5" }}>{BRAND.tagline}</div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
