import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { DIFFICULTY_IDS, EXPERIENCE_IDS, ROLE_IDS } from "@/config/options";
import { requireUser } from "@/server/auth";
import { handler, readJson } from "@/server/http";
import { refs, toProfile } from "@/server/services/store";

export const GET = handler(async (req: Request) => {
  const user = await requireUser(req);
  const ref = refs.user(user.uid);
  let snap = await ref.get();
  if (!snap.exists) {
    // Only the display name is stored — no email or other personal data.
    await ref.set({ displayName: user.name, onboarded: false, createdAt: FieldValue.serverTimestamp() });
    snap = await ref.get();
  }
  return Response.json({ profile: toProfile(snap) });
});

const updateSchema = z
  .object({
    displayName: z.string().trim().min(1).max(40).nullable(),
    role: z.enum(ROLE_IDS),
    experience: z.enum(EXPERIENCE_IDS),
    difficulty: z.enum(DIFFICULTY_IDS),
    onboarded: z.literal(true),
  })
  .partial()
  .strict();

export const PATCH = handler(async (req: Request) => {
  const user = await requireUser(req);
  const body = updateSchema.parse(await readJson(req));
  const ref = refs.user(user.uid);
  await ref.set({ ...body, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  return Response.json({ profile: toProfile(await ref.get()) });
});
