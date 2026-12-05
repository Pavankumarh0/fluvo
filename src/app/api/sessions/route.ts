import { z } from "zod";
import { INTERVIEW_TYPE_IDS, QUESTION_COUNTS, ROLE_IDS } from "@/config/options";
import { requireUser } from "@/server/auth";
import { handler, readJson } from "@/server/http";
import { createSession, listSessions } from "@/server/services/sessions";

export const maxDuration = 60;

const createSchema = z.object({
  role: z.enum(ROLE_IDS),
  interviewType: z.enum(INTERVIEW_TYPE_IDS),
  questionCount: z.number().int().refine((n) => (QUESTION_COUNTS as readonly number[]).includes(n)),
});

/** Practice history. */
export const GET = handler(async (req: Request) => {
  const user = await requireUser(req);
  return Response.json({ sessions: await listSessions(user.uid) });
});

/** Create a session: selects (and if needed, generates) interview questions. */
export const POST = handler(async (req: Request) => {
  const user = await requireUser(req);
  const input = createSchema.parse(await readJson(req));
  return Response.json({ session: await createSession(user.uid, input) }, { status: 201 });
});
