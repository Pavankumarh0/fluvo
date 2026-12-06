/**
 * Plans shown on the website. Only "live" plans can be used today; paid plans
 * are "coming_soon" until payments exist, and the site labels them that way.
 * Prices are in INR. Change them here and every page updates.
 *
 * Unit economics (from configured provider rates, see src/server/env.ts):
 * a 5-question session with ~60 s answers costs about $0.035 (≈ ₹3), mostly
 * speech-to-text. Interviewer lines and question audio are cached and shared.
 */

export type PlanStatus = "live" | "coming_soon";

export interface Plan {
  id: "free" | "sprint" | "pro" | "campus";
  name: string;
  status: PlanStatus;
  /** Display price, e.g. "₹0", "₹99". null = "Contact us". */
  price: string | null;
  period: string;
  pitch: string;
  features: string[];
  cta: { label: string; href: string };
  highlight?: boolean;
}

export const PLANS: Plan[] = [
  {
    id: "free",
    name: "Free",
    status: "live",
    price: "₹0",
    period: "forever",
    pitch: "Everything you need to start practising today.",
    features: [
      "Live practice calls with Asha, your AI interviewer",
      "Follow-up questions based on what you actually say",
      "HR, role-specific and mixed questions",
      "Scores for grammar, fluency, clarity, structure and relevance",
      "Exact corrections and an improved answer",
      "History and progress tracking",
    ],
    cta: { label: "Start free", href: "/signin" },
  },
  {
    id: "sprint",
    name: "Interview Sprint",
    status: "coming_soon",
    price: "₹99",
    period: "14 days",
    pitch: "An interview coming up? Go all in for two weeks.",
    features: [
      "Everything in Free",
      "Longer 8-question mock interviews",
      "Questions tailored to a job description you paste",
      "Downloadable feedback report",
    ],
    cta: { label: "Start free today", href: "/signin" },
    highlight: true,
  },
  {
    id: "pro",
    name: "Pro",
    status: "coming_soon",
    price: "₹249",
    period: "month",
    pitch: "For a full job search, month after month.",
    features: [
      "Everything in Interview Sprint",
      "Company-style interview packs",
      "Weekly progress report with focus areas",
      "Priority access to new interviewers and roles",
    ],
    cta: { label: "Start free today", href: "/signin" },
  },
  {
    id: "campus",
    name: "Colleges",
    status: "coming_soon",
    price: null,
    period: "per placement season",
    pitch: "For placement cells and training institutes.",
    features: [
      "Seats for a whole batch",
      "Readiness dashboard for placement officers",
      "Custom question sets for visiting companies",
      "Onboarding session for students",
    ],
    cta: { label: "Talk to us", href: "/for-colleges" },
  },
];

export const PRICING_FAQS: { q: string; a: string }[] = [
  {
    q: "Is the free plan really free?",
    a: "Yes. No card, no trial that runs out. The free plan has a usage limit that resets every few hours, like a phone data pack that refills, so we can keep it free for everyone.",
  },
  {
    q: "When will paid plans be available?",
    a: "Interview Sprint (₹99 for 14 days, one-time, no auto-renewal) opens as soon as online payments go live, and the app shows it on the Upgrade page. Pro is coming soon.",
  },
  {
    q: "How do the usage limits work?",
    a: "Your first practice call opens a usage window. When the window's calls are used up, you can practise again once it resets, a few hours later. The app always shows when that is. There is also a weekly cap so we can keep costs low. Interview Sprint raises both limits.",
  },
  {
    q: "Will my practice history carry over to a paid plan?",
    a: "Yes. Your history and progress stay with your account whichever plan you use.",
  },
  {
    q: "Can I get more free practice calls?",
    a: "Yes. Invite friends from your profile. When a friend joins with your link and finishes their first practice call, you get 3 bonus calls and they get 2. Bonus calls are used after your current window or weekly calls run out.",
  },
  {
    q: "Do you offer plans for colleges?",
    a: "Yes. We're working with placement cells and training institutes on batch plans. Visit the colleges page to get in touch.",
  },
];
