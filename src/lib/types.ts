import type {
  DifficultyId,
  ExperienceId,
  FocusAreaId,
  InterviewTypeId,
  RoleId,
  ScoreDimension,
} from "@/config/options";

/** Dates cross the API boundary as ISO strings. */
export type ISODate = string;

export interface Profile {
  displayName: string | null;
  role: RoleId | null;
  experience: ExperienceId | null;
  difficulty: DifficultyId | null;
  onboarded: boolean;
  createdAt: ISODate | null;
}

export interface Question {
  id: string;
  text: string;
  /** Short coaching hint shown under the question. */
  tip: string;
  /** Set when the interviewer asked this as a follow-up to what the candidate said (id of the original question). */
  followUpOf?: string;
}

export interface SessionSummary {
  id: string;
  role: RoleId;
  interviewType: InterviewTypeId;
  questionCount: number;
  answeredCount: number;
  status: "active" | "completed";
  averageScore: number | null;
  createdAt: ISODate;
  completedAt: ISODate | null;
}

export interface SessionDetail extends SessionSummary {
  questions: Question[];
  attempts: Attempt[];
}

export type Scores = Record<ScoreDimension, number>;

export interface Mistake {
  original: string;
  correction: string;
  explanation: string;
}

export interface Evaluation {
  scores: Scores;
  /** 0–100, computed server-side from dimension scores (not trusted from the model). */
  overall: number;
  /** 0–100 averages of language (grammar/fluency/clarity) vs answer (structure/relevance). */
  languageScore: number;
  answerScore: number;
  strengths: string[];
  improvements: string[];
  mistakes: Mistake[];
  improvedAnswer: string;
  recommendation: string;
  focusAreas: FocusAreaId[];
}

export interface Attempt {
  id: string;
  sessionId: string;
  questionId: string;
  questionText: string;
  attemptNumber: number;
  durationSec: number;
  wordsPerMinute: number | null;
  transcript: string;
  detectedLanguage: string | null;
  status: "transcribed" | "evaluated" | "evaluation_failed";
  evaluation: Evaluation | null;
  hasAudio: boolean;
  createdAt: ISODate;
}

export interface ProgressPoint {
  at: ISODate;
  overall: number;
  languageScore: number;
  answerScore: number;
}

export interface Progress {
  sessionsCount: number;
  questionsCompleted: number;
  attemptsCount: number;
  averageScores: Scores | null;
  averageOverall: number | null;
  trend: ProgressPoint[];
  improvementAreas: { id: FocusAreaId; count: number }[];
  streakDays: number;
  lastPracticeAt: ISODate | null;
}

export interface UsageStatus {
  plan: "free" | "sprint";
  /** When a paid plan ends (ISO), null on Free. */
  planUntil: ISODate | null;
  /** Claude-style usage window: opens on first use, resets `hours` later. */
  window: {
    hours: number;
    startedAt: ISODate | null;
    /** null = no open window; the next call starts a fresh one. */
    resetsAt: ISODate | null;
    limits: { sessions: number; answers: number; tts: number };
    used: { sessions: number; answers: number; tts: number };
  };
  /** Rolling 7-day cap on practice calls. */
  weekly: { limit: number; used: number; resetsAt: ISODate | null };
  /** Extra practice calls earned by inviting friends (used after the window or week runs out). */
  bonusSessions: number;
  /** The user asked to be told when paid plans open. */
  upgradeInterest: boolean;
  /** Checkout is configured on the server (otherwise the app offers "Notify me"). */
  paymentsLive: boolean;
}

export interface ApiErrorBody {
  error: { code: string; message: string; retryable?: boolean };
}
