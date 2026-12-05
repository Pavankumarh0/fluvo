/**
 * Limited, curated option sets for the MVP. Shared by client (UI) and server
 * (request validation), so the browser can never send an unknown value.
 */

export const ROLES = [
  {
    id: "customer_support",
    label: "Customer Support",
    blurb: "Calm, clear answers for support and service roles",
  },
  {
    id: "sales",
    label: "Sales",
    blurb: "Persuasion, targets and handling objections",
  },
  {
    id: "bpo",
    label: "BPO / Voice Process",
    blurb: "Voice process, shifts and customer calls",
  },
  {
    id: "it_fresher",
    label: "Entry-level IT",
    blurb: "Projects, problem solving and teamwork",
  },
  {
    id: "graduate",
    label: "Fresh Graduate (any role)",
    blurb: "Common questions every first interview asks",
  },
] as const;

export type RoleId = (typeof ROLES)[number]["id"];
export const ROLE_IDS = ROLES.map((r) => r.id) as [RoleId, ...RoleId[]];

export const EXPERIENCE_LEVELS = [
  { id: "student", label: "Final-year student" },
  { id: "fresher", label: "Fresh graduate" },
  { id: "under_1y", label: "Less than 1 year" },
  { id: "1_2y", label: "1–2 years" },
] as const;
export type ExperienceId = (typeof EXPERIENCE_LEVELS)[number]["id"];
export const EXPERIENCE_IDS = EXPERIENCE_LEVELS.map((e) => e.id) as [ExperienceId, ...ExperienceId[]];

export const DIFFICULTIES = [
  { id: "freeze", label: "I freeze or go blank", hint: "We'll keep questions familiar and build your rhythm." },
  { id: "grammar", label: "Grammar mistakes", hint: "Feedback will point out exact corrections." },
  { id: "structure", label: "My answers ramble", hint: "We'll coach you on a clear beginning, middle and end." },
  { id: "vocabulary", label: "Finding the right words", hint: "You'll see stronger phrases you can reuse." },
  { id: "fillers", label: "Too many \"umm\" and \"like\"", hint: "We'll flag filler words in your transcript." },
] as const;
export type DifficultyId = (typeof DIFFICULTIES)[number]["id"];
export const DIFFICULTY_IDS = DIFFICULTIES.map((d) => d.id) as [DifficultyId, ...DifficultyId[]];

export const INTERVIEW_TYPES = [
  { id: "hr", label: "HR & Behavioural", blurb: "About you, strengths, goals, teamwork" },
  { id: "role", label: "Role-specific", blurb: "Situations from the job you want" },
  { id: "mixed", label: "Mixed", blurb: "A realistic blend of both" },
] as const;
export type InterviewTypeId = (typeof INTERVIEW_TYPES)[number]["id"];
export const INTERVIEW_TYPE_IDS = INTERVIEW_TYPES.map((t) => t.id) as [InterviewTypeId, ...InterviewTypeId[]];

export const QUESTION_COUNTS = [3, 5] as const;
export type QuestionCount = (typeof QUESTION_COUNTS)[number];

/** Recording limits (seconds). Kept in sync with server validation. */
export const RECORDING = {
  minSeconds: 3,
  maxSeconds: 120,
  sampleRate: 16000,
} as const;

/** Areas the evaluator can tag; used to aggregate "common improvement areas". */
export const FOCUS_AREAS = [
  { id: "grammar", label: "Grammar" },
  { id: "fluency", label: "Fluency & filler words" },
  { id: "clarity", label: "Clarity" },
  { id: "structure", label: "Answer structure" },
  { id: "relevance", label: "Staying on topic" },
  { id: "examples", label: "Using specific examples" },
  { id: "detail", label: "Enough detail" },
  { id: "conciseness", label: "Being concise" },
  { id: "vocabulary", label: "Word choice" },
] as const;
export type FocusAreaId = (typeof FOCUS_AREAS)[number]["id"];
export const FOCUS_AREA_IDS = FOCUS_AREAS.map((f) => f.id) as [FocusAreaId, ...FocusAreaId[]];

export const SCORE_DIMENSIONS = [
  { id: "grammar", label: "Grammar", group: "language" },
  { id: "fluency", label: "Fluency", group: "language" },
  { id: "clarity", label: "Clarity", group: "language" },
  { id: "structure", label: "Structure", group: "answer" },
  { id: "relevance", label: "Relevance", group: "answer" },
] as const;
export type ScoreDimension = (typeof SCORE_DIMENSIONS)[number]["id"];

export function labelFor<T extends { id: string; label: string }>(list: readonly T[], id: string | undefined | null) {
  return list.find((x) => x.id === id)?.label ?? "—";
}
