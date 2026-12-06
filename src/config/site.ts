import { BRAND } from "./brand";
import type { RoleId } from "./options";

/**
 * Public website configuration: canonical URL, contact, and marketing copy.
 * NEXT_PUBLIC_SITE_URL should be the production domain (e.g. https://bolra.in).
 * On Vercel it falls back to the project's production domain automatically.
 */
function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

export const SITE = {
  url: resolveSiteUrl(),
  name: BRAND.name,
  /** Shown on legal pages and in structured data when set. */
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || null,
  locale: "en_IN",
  title: `${BRAND.name}: AI Mock Interview Practice. Speak Better, Get Hired`,
  description:
    "Practise job interviews out loud with Asha, an AI interviewer, on a phone-style call. Get instant feedback on grammar, fluency and clarity, plus a stronger version of your own answer. Free for freshers.",
} as const;

export interface RolePage {
  slug: string;
  role: RoleId;
  name: string;
  /** Page <title> (kept under ~60 characters with the brand suffix). */
  metaTitle: string;
  /** Meta description (~150–160 characters). */
  metaDescription: string;
  h1: string;
  intro: string;
  lookingFor: { title: string; body: string }[];
  mistakes: string[];
  faqs: { q: string; a: string }[];
}

export const ROLE_PAGES: RolePage[] = [
  {
    slug: "customer-support",
    role: "customer_support",
    name: "Customer Support",
    metaTitle: "Customer Support Interview Questions & AI Practice",
    metaDescription:
      "Practise customer support interview questions out loud with an AI interviewer. Sample questions, what recruiters look for, and instant feedback on your answers.",
    h1: "Customer support interview practice",
    intro:
      "Support interviews test how you sound as much as what you say: calm, clear and patient. Practise the questions recruiters actually ask, out loud, and get feedback on exactly what to improve.",
    lookingFor: [
      { title: "Calm under pressure", body: "Can you handle an upset customer without getting defensive? Walk through your steps out loud." },
      { title: "Clear, simple language", body: "Short sentences, no jargon, and checking that the customer understood." },
      { title: "Ownership", body: "Showing you'll follow up and close the loop, even when you don't know the answer straight away." },
    ],
    mistakes: [
      "Saying \"I am a people person\" without an example to prove it.",
      "Rushing through the steps of handling a complaint.",
      "Long, rambling answers. Support teams value concise communication.",
    ],
    faqs: [
      {
        q: "What questions are asked in a customer support interview?",
        a: "Expect questions about handling angry customers, what good service means to you, answering questions you don't know, explaining technical issues simply, and managing many requests at once. You can practise all of these out loud with Asha.",
      },
      {
        q: "How do I answer \"How would you handle an angry customer?\"",
        a: "Show a clear sequence: listen without interrupting, apologise for the experience, confirm you understood the problem, solve it or explain the next step, and follow up. A short real example makes it much stronger.",
      },
      {
        q: "Do I need experience for a customer support job?",
        a: "Many support roles hire freshers. Interviewers look for clear communication, patience and a willingness to learn, and those are exactly what speaking practice builds.",
      },
    ],
  },
  {
    slug: "sales",
    role: "sales",
    name: "Sales",
    metaTitle: "Sales Interview Questions & AI Mock Interview",
    metaDescription:
      "Practise sales interview questions like \"Sell me this pen\" out loud with an AI interviewer. Learn what recruiters look for and get instant feedback.",
    h1: "Sales interview practice",
    intro:
      "Sales interviews are a live audition: how you speak is the product. Practise objection handling, \"sell me this pen\" and target questions out loud until your answers sound confident and natural.",
    lookingFor: [
      { title: "Asking before pitching", body: "Strong candidates ask about the buyer's needs before listing features." },
      { title: "Resilience", body: "How you handle a \"no\", and what you do next, matters more than a perfect pitch." },
      { title: "Numbers and plans", body: "Breaking a target into daily actions shows you think like a salesperson." },
    ],
    mistakes: [
      "Listing product features without linking them to the buyer's needs.",
      "Sounding scripted. Practise until answers flow naturally.",
      "Avoiding numbers when asked about targets.",
    ],
    faqs: [
      {
        q: "How do I answer \"Sell me this pen\"?",
        a: "Don't start by describing the pen. Ask a couple of questions about how the interviewer uses a pen, then connect one or two features to what they told you, and ask for the sale.",
      },
      {
        q: "How do I handle \"Your product is too expensive\" in an interview?",
        a: "Acknowledge the concern, ask what they're comparing it with, then refocus on value: the outcome or savings the product delivers compared with its price.",
      },
      {
        q: "Can freshers get sales jobs?",
        a: "Yes. Many sales teams hire freshers for confidence, communication and drive. Practising out loud is the fastest way to show all three in an interview.",
      },
    ],
  },
  {
    slug: "bpo",
    role: "bpo",
    name: "BPO / Voice Process",
    metaTitle: "BPO Interview Questions for Freshers & Voice Practice",
    metaDescription:
      "Practise BPO and voice process interview questions out loud with an AI interviewer. Improve fluency, clarity and call handling with instant feedback.",
    h1: "BPO & voice process interview practice",
    intro:
      "In a voice process interview, your spoken English is the job. Practise call openings, difficult callers and \"Why BPO?\" out loud, and get feedback on fluency, grammar and clarity after every answer.",
    lookingFor: [
      { title: "Fluency and clarity", body: "A steady pace, clear pronunciation and few filler words like \"umm\" or \"basically\"." },
      { title: "Call handling", body: "A polite opening, active listening and guiding the call to a resolution." },
      { title: "Commitment", body: "Comfort with shifts, targets and repetitive work, and a positive reason for choosing BPO." },
    ],
    mistakes: [
      "Saying you want a BPO job \"only for the salary\".",
      "Speaking too fast when nervous. Slow down and pause between ideas.",
      "Filler words that make answers sound unsure.",
    ],
    faqs: [
      {
        q: "What questions are asked in a BPO interview for freshers?",
        a: "Common ones are: tell me about yourself, why BPO, comfort with night shifts, how you'd handle a caller who can't understand you, and how you'd open a customer call. Many interviews also include a short voice or versant-style round.",
      },
      {
        q: "How can I improve my English for a voice process interview?",
        a: "Speak answers out loud every day and review them. Bolra's feedback points out exact grammar fixes and filler words, and shows a stronger version of your own answer you can practise.",
      },
      {
        q: "How do I answer \"Why do you want to join BPO?\"",
        a: "Talk about building communication skills, working with customers and growing into a team lead or quality role, not only the salary.",
      },
    ],
  },
  {
    slug: "it-fresher",
    role: "it_fresher",
    name: "Entry-level IT",
    metaTitle: "IT Fresher Interview Questions: HR & Project Practice",
    metaDescription:
      "Practise IT fresher HR and project interview questions out loud. Learn to explain your final-year project clearly and get AI feedback on every answer.",
    h1: "IT fresher interview practice",
    intro:
      "Technical skills get you shortlisted. Explaining them clearly gets you hired. Practise describing your projects, problem-solving approach and learning habits out loud until they sound clear and confident.",
    lookingFor: [
      { title: "Clear project stories", body: "The problem, your role, the tech used and the result, in about a minute." },
      { title: "Problem-solving approach", body: "How you break down something new: understand, research, try, test." },
      { title: "Honest reflection", body: "What went wrong in a project and what you'd do differently." },
    ],
    mistakes: [
      "Listing technologies instead of explaining what you built and why.",
      "Using jargon when asked to explain something simply.",
      "Taking credit for the whole team's work, or hiding your own contribution.",
    ],
    faqs: [
      {
        q: "How do I explain my final-year project in an interview?",
        a: "Use four parts: the problem, your specific role, the technology and why you chose it, and the result. Practise saying it out loud in under 90 seconds.",
      },
      {
        q: "What HR questions are asked to IT freshers?",
        a: "Tell me about yourself, your strengths and weaknesses, a project that didn't go to plan, how you keep skills up to date, and where you see yourself in three years.",
      },
      {
        q: "Does Bolra ask coding questions?",
        a: "No. Bolra focuses on the spoken part of interviews: HR and role questions where communication decides the outcome.",
      },
    ],
  },
  {
    slug: "freshers",
    role: "graduate",
    name: "Freshers (any role)",
    metaTitle: "Interview Questions for Freshers: Practise Out Loud",
    metaDescription:
      "The most common interview questions for freshers, from \"Tell me about yourself\" to \"Why should we hire you?\". Practise out loud with an AI interviewer for free.",
    h1: "Interview practice for freshers",
    intro:
      "Your first interview is mostly the same handful of questions. Practise them out loud with an AI interviewer, fix your grammar and filler words, and walk in already knowing what you'll say.",
    lookingFor: [
      { title: "A confident introduction", body: "\"Tell me about yourself\" in about a minute: present, past and future." },
      { title: "Proof, not adjectives", body: "Short examples from college, projects or part-time work that back up your strengths." },
      { title: "Willingness to learn", body: "How you take feedback and what you're doing to grow." },
    ],
    mistakes: [
      "Reciting your resume line by line for \"Tell me about yourself\".",
      "Naming a fake weakness like \"I'm a perfectionist\".",
      "Memorised answers that fall apart when the question changes slightly.",
    ],
    faqs: [
      {
        q: "How should a fresher answer \"Tell me about yourself\"?",
        a: "Spend about a minute on present, past and future: what you're studying or just completed, one or two things you've done that fit the job, and why this role is your next step.",
      },
      {
        q: "How can I practise for an interview at home?",
        a: "Answer real questions out loud, not just in your head, then review what you said. Bolra runs a mock interview call and shows a transcript, scores and a stronger version of your answer.",
      },
      {
        q: "How long should my interview answers be?",
        a: "Most answers should be 45 to 90 seconds. Long enough to give an example, short enough to keep the interviewer engaged.",
      },
    ],
  },
];

export const rolePageBySlug = (slug: string) => ROLE_PAGES.find((r) => r.slug === slug);

export const HOME_FAQS: { q: string; a: string }[] = [
  {
    q: `What is ${BRAND.name}?`,
    a: `${BRAND.name} is an AI mock interview app. Asha, an AI interviewer, asks you real interview questions on a phone-style call. You answer out loud and get feedback on grammar, fluency, clarity, structure and relevance, plus a stronger version of your own answer.`,
  },
  {
    q: `Is ${BRAND.name} free?`,
    a: "Yes. Every feature available today is free, with a daily practice limit and no card needed. Paid plans for intensive preparation are coming soon.",
  },
  {
    q: "Do I need a camera?",
    a: "No. Practice is voice-only, like a phone screening round. You just need a microphone. Headphones give the smoothest call.",
  },
  {
    q: "Who is it for?",
    a: "Students and freshers preparing for their first job, especially customer support, sales, BPO/voice process and entry-level IT interviews.",
  },
  {
    q: "Does it work with an Indian accent?",
    a: "Yes. Speech recognition is built for Indian voices and Indian English, and you can speak naturally.",
  },
  {
    q: "What feedback do I get?",
    a: "An overall score, scores for grammar, fluency, clarity, structure and relevance, exact corrections for the mistakes you made, what went well, and an improved version of your answer that you can listen to and practise.",
  },
  {
    q: "Is my practice private?",
    a: "Yes. There's no video, your practice history is only visible to you, and your answers are never shared publicly.",
  },
  {
    q: "Can I use it on my phone?",
    a: `Yes. ${BRAND.name} works in your phone's browser and can be installed to your home screen like an app.`,
  },
];

/** Open Graph fields every page shares (a page-level `openGraph` replaces the parent's, so spread this in). */
export const OG_BASE = { siteName: SITE.name, locale: SITE.locale, type: "website" as const };

/**
 * Real testimonials only: add a quote once a user has agreed to it being shown.
 * The landing page hides the section while this list is empty. Never invent entries.
 */
export const TESTIMONIALS: { quote: string; name: string; detail: string }[] = [];
