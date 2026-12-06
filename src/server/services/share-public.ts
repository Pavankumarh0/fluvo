import "server-only";
import { cacheLife } from "next/cache";
import { ROLES, labelFor } from "@/config/options";
import { readShare } from "./shares";

export interface PublicShare {
  score: number;
  role: string | null;
  answered: number;
  code: string | null;
}

/** Score cards never change once created, so they're cached for a long time. */
export async function getPublicShare(id: string): Promise<PublicShare | null> {
  "use cache";
  cacheLife("days");
  const s = await readShare(id);
  if (!s) return null;
  return {
    score: s.score,
    role: s.role ? labelFor(ROLES, s.role) : null,
    answered: s.answered,
    code: s.code,
  };
}
