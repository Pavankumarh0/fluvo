import "server-only";
import { createHash } from "node:crypto";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { z } from "zod";
import { ROLES, type InterviewTypeId, type RoleId } from "@/config/options";
import type { Question } from "@/lib/types";
import { serverEnv } from "../env";
import { adminDb } from "../firebase-admin";
import { llm } from "../providers";
import { QUESTIONS_SCHEMA, QUESTIONS_SYSTEM, questionsUserPrompt, PROMPT_VERSION } from "../prompts";
import { HR_SEED, ROLE_SEED } from "../question-seed";

const POOL_GENERATE_COUNT = 12;

const generatedSchema = z.object({
  questions: z.array(z.object({ text: z.string().min(8).max(300), tip: z.string().min(4).max(300) })),
});

export function questionId(text: string): string {
  return createHash("sha1").update(text.trim().toLowerCase()).digest("hex").slice(0, 16);
}

function toQuestion(q: { text: string; tip: string }): Question {
  return { id: questionId(q.text), text: q.text.trim(), tip: q.tip.trim() };
}

function seedFor(role: RoleId, kind: "hr" | "role"): Question[] {
  return (kind === "hr" ? HR_SEED : ROLE_SEED[role]).map(toQuestion);
}

/**
 * Returns the shared question pool for a role + kind. Pools are generated once
 * by the LLM, stored in Firestore and reused by every user until they age out,
 * so question generation cost is per-pool, not per-session.
 */
async function getPool(role: RoleId, kind: "hr" | "role"): Promise<Question[]> {
  const seed = seedFor(role, kind);
  // HR questions are role-agnostic in the seed, but the AI pool is tailored per role.
  const ref = adminDb().doc(`questionBank/${role}__${kind}`);
  const snap = await ref.get();
  const maxAgeMs = serverEnv.questionBank.maxAgeDays * 86_400_000;

  if (snap.exists) {
    const updatedAt = (snap.get("updatedAt") as Timestamp | undefined)?.toMillis() ?? 0;
    const stored = (snap.get("questions") as Question[] | undefined) ?? [];
    const fresh = Date.now() - updatedAt < maxAgeMs && snap.get("promptVersion") === PROMPT_VERSION;
    if (stored.length && fresh) return dedupe([...seed, ...stored]);
  }

  const provider = llm();
  if (!provider.isConfigured()) return seed;

  // Simple lease so concurrent first requests don't all trigger generation.
  const leaseOk = await adminDb().runTransaction(async (tx) => {
    const s = await tx.get(ref);
    const lease = (s.get("generatingUntil") as Timestamp | undefined)?.toMillis() ?? 0;
    if (lease > Date.now()) return false;
    tx.set(ref, { generatingUntil: Timestamp.fromMillis(Date.now() + 60_000) }, { merge: true });
    return true;
  });
  if (!leaseOk) {
    const stored = (snap.get("questions") as Question[] | undefined) ?? [];
    return dedupe([...seed, ...stored]);
  }

  try {
    const roleLabel = ROLES.find((r) => r.id === role)?.label ?? role;
    const result = await provider.completeJson({
      operation: "questions",
      system: QUESTIONS_SYSTEM,
      user: questionsUserPrompt(roleLabel, kind, POOL_GENERATE_COUNT),
      schemaName: "question_pool",
      schema: QUESTIONS_SCHEMA as unknown as Record<string, unknown>,
      maxOutputTokens: serverEnv.openai.maxOutputTokensQuestions,
      uid: null,
    });
    const parsed = generatedSchema.parse(result.data);
    const generated = parsed.questions.slice(0, POOL_GENERATE_COUNT).map(toQuestion);
    await ref.set({
      questions: generated,
      role,
      kind,
      model: result.model,
      promptVersion: PROMPT_VERSION,
      updatedAt: FieldValue.serverTimestamp(),
      generatingUntil: FieldValue.delete(),
    }, { merge: true }); // merge: replaces these fields (incl. questions), clears the lease
    return dedupe([...seed, ...generated]);
  } catch (err) {
    // Generation failure must never block practice: fall back to seed + any stale pool.
    console.warn("[questions] pool generation failed:", err instanceof Error ? err.message : err);
    await ref.set({ generatingUntil: FieldValue.delete() }, { merge: true }).catch(() => {});
    const stored = (snap.get("questions") as Question[] | undefined) ?? [];
    return dedupe([...seed, ...stored]);
  }
}

function dedupe(list: Question[]): Question[] {
  const seen = new Set<string>();
  return list.filter((q) => (seen.has(q.id) ? false : (seen.add(q.id), true)));
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Picks questions for a session, preferring ones the user hasn't seen recently.
 * "Tell me about yourself" opens HR/mixed sessions, as in real interviews.
 */
export async function pickQuestions(
  role: RoleId,
  type: InterviewTypeId,
  count: number,
  recentlySeen: string[],
): Promise<Question[]> {
  const recent = new Set(recentlySeen);
  const rank = (pool: Question[]) => {
    const s = shuffle(pool);
    return [...s.filter((q) => !recent.has(q.id)), ...s.filter((q) => recent.has(q.id))];
  };

  let picked: Question[];
  if (type === "mixed") {
    const [hr, rl] = await Promise.all([getPool(role, "hr"), getPool(role, "role")]);
    const hrCount = Math.ceil(count / 2);
    picked = dedupe([...rank(hr).slice(0, hrCount), ...rank(rl).slice(0, count - hrCount)]);
  } else {
    picked = rank(await getPool(role, type)).slice(0, count);
  }

  if (type !== "role") {
    const intro = toQuestion(HR_SEED[0]);
    if (!recent.has(intro.id) && !picked.some((q) => q.id === intro.id)) {
      picked = [intro, ...picked.slice(0, count - 1)];
    }
  }
  return picked;
}
