import type { DifficultyId, FocusAreaId, InterviewTypeId } from "@/config/options";
import type { Progress } from "./types";

/**
 * Daily recommendation is rule-based (no AI call): it uses the user's stated
 * difficulty and, once they have history, their most frequent improvement area.
 */
const BY_FOCUS: Record<FocusAreaId, string> = {
  grammar: "Speak in short, complete sentences today. Shorter sentences mean fewer grammar slips.",
  fluency: "Pause silently instead of saying \"umm\". A one-second pause sounds confident.",
  clarity: "Lead with your main point in the first sentence, then explain it.",
  structure: "Use STAR for every story: Situation, Task, Action, Result.",
  relevance: "Repeat the key words of the question in your first sentence to stay on topic.",
  examples: "Back every claim with one real example from college, a project or a job.",
  detail: "Aim for 45–90 seconds per answer — add one more specific detail.",
  conciseness: "Keep answers under 90 seconds. Say your point, prove it once, then stop.",
  vocabulary: "Swap vague words like \"good\" and \"nice\" for specific ones like \"reliable\" or \"organised\".",
};

const BY_DIFFICULTY: Record<DifficultyId, string> = {
  freeze: "Start with familiar questions. Take a breath and say your first sentence slowly.",
  grammar: "Focus on complete, simple sentences. You'll see exact corrections after each answer.",
  structure: "Try a simple shape: point, example, result. Then stop.",
  vocabulary: "Keep it simple and specific. Check the improved answer for phrases to reuse.",
  fillers: "Replace each \"umm\" with a short silent pause. Watch the transcript for fillers.",
};

export function dailyRecommendation(
  difficulty: DifficultyId | null,
  progress: Progress | null,
): { tip: string; interviewType: InterviewTypeId; questionCount: 3 | 5 } {
  const top = progress?.improvementAreas[0]?.id;
  const tip = top ? BY_FOCUS[top] : difficulty ? BY_DIFFICULTY[difficulty] : BY_DIFFICULTY.freeze;
  const types: InterviewTypeId[] = ["hr", "role", "mixed"];
  const isNew = !progress || progress.sessionsCount === 0;
  const interviewType = isNew ? "hr" : types[new Date().getDate() % types.length];
  return { tip, interviewType, questionCount: isNew ? 3 : 5 };
}
