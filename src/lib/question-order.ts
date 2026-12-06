import type { Question } from "./types";

/** Interview order: each planned question followed by the follow-ups asked on it. */
export function orderQuestions(questions: Question[]): Question[] {
  const out: Question[] = [];
  for (const q of questions) {
    if (q.followUpOf) continue;
    out.push(q, ...questions.filter((f) => f.followUpOf === q.id));
  }
  // Keep any follow-up whose original question is missing, rather than dropping it.
  for (const q of questions) if (!out.includes(q)) out.push(q);
  return out;
}
