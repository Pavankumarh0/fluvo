/**
 * Product identity. The name is configurable so a future rebrand (see docs/NAMING.md)
 * only needs NEXT_PUBLIC_APP_NAME changed — no code edits.
 */
export const BRAND = {
  name: process.env.NEXT_PUBLIC_APP_NAME?.trim() || "Fluvoca",
  tagline: "Speak better. Get hired.",
  description:
    "Short AI-powered interview practice for first-time job seekers. Answer real questions out loud and get clear, specific feedback.",
  colors: {
    navy: "#080D2B",
    lime: "#C7FF26",
    white: "#FFFFFF",
  },
} as const;
