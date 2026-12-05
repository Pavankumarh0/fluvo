import "server-only";
import { FOCUS_AREA_IDS } from "@/config/options";

/**
 * All prompts and output schemas live here. Prompts are deliberately short:
 * every token is paid for on every call.
 */

export const PROMPT_VERSION = "2026-12-05.1";

/* ----------------------------- Questions ----------------------------- */

export const QUESTIONS_SYSTEM = `You write realistic interview questions for first-time job seekers in India.
Rules: questions an actual interviewer would ask an entry-level candidate; one question per item; plain, simple English; no multi-part questions; no trick or illegal questions (age, religion, marriage, caste). Each tip is one short sentence on how to structure a good answer.`;

export function questionsUserPrompt(roleLabel: string, kind: "hr" | "role", count: number): string {
  const focus =
    kind === "hr"
      ? "HR and behavioural questions (about yourself, strengths, weaknesses, goals, teamwork, pressure, why this job)"
      : `role-specific situational and skill questions for a ${roleLabel} position`;
  return `Write ${count} distinct ${focus}. Target role: ${roleLabel}. Mix easy and moderate difficulty.`;
}

export const QUESTIONS_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["questions"],
  properties: {
    questions: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["text", "tip"],
        properties: {
          text: { type: "string" },
          tip: { type: "string" },
        },
      },
    },
  },
} as const;

/* ----------------------------- Evaluation ----------------------------- */

export const EVALUATION_SYSTEM = `You are a supportive, precise interview speaking coach for first-time job seekers.
You receive a spoken answer as an automatic transcript (it may contain filler words and transcription errors; do not penalise likely transcription errors like misheard names).
Score each dimension 0-10 using this rubric:
- grammar: correctness of sentences. 9-10 almost no errors; 6-8 a few errors that don't block meaning; 3-5 frequent errors; 0-2 hard to follow.
- fluency: flow judged from the transcript only: filler words, restarts, broken sentences, and the given speaking pace. Do NOT judge accent, voice or confidence.
- clarity: how easily a listener understands the point; precise words, no vagueness.
- structure: clear opening, supporting detail or example, and close (e.g. STAR for situations).
- relevance: directly answers the question asked.
grammar/fluency/clarity are LANGUAGE quality; structure/relevance are ANSWER quality. Keep them separate.
Be specific and quote the candidate's own words in mistakes. Keep each list item to one sentence. Max 3 strengths, 3 improvements, 4 mistakes.
improved_answer: rewrite THEIR answer in natural spoken English at an entry-level candidate's level, keeping their real facts (do not invent achievements; use [brackets] for details they should fill in). 60-120 words.
recommendation: one concrete action for their next attempt.
focus_areas: 1-2 tags for what to work on most.
If the answer is not in English, still evaluate the content and note in improvements that the interview answer should be in English.`;

export function evaluationUserPrompt(input: {
  roleLabel: string;
  experienceLabel: string;
  question: string;
  transcript: string;
  durationSec: number;
  wordsPerMinute: number | null;
  language: string | null;
}): string {
  return [
    `Role: ${input.roleLabel} (${input.experienceLabel})`,
    `Question: ${input.question}`,
    `Answer duration: ${Math.round(input.durationSec)}s; pace: ${input.wordsPerMinute ?? "unknown"} words/min; detected language: ${input.language ?? "unknown"}`,
    `Transcript: """${input.transcript}"""`,
  ].join("\n");
}

const int = { type: "integer" } as const;
const strArr = { type: "array", items: { type: "string" } } as const;

export const EVALUATION_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "scores",
    "strengths",
    "improvements",
    "mistakes",
    "improved_answer",
    "recommendation",
    "focus_areas",
  ],
  properties: {
    scores: {
      type: "object",
      additionalProperties: false,
      required: ["grammar", "fluency", "clarity", "structure", "relevance"],
      properties: { grammar: int, fluency: int, clarity: int, structure: int, relevance: int },
    },
    strengths: strArr,
    improvements: strArr,
    mistakes: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["original", "correction", "explanation"],
        properties: {
          original: { type: "string" },
          correction: { type: "string" },
          explanation: { type: "string" },
        },
      },
    },
    improved_answer: { type: "string" },
    recommendation: { type: "string" },
    focus_areas: { type: "array", items: { type: "string", enum: FOCUS_AREA_IDS } },
  },
} as const;
