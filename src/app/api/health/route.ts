import { connection } from "next/server";
import { missingServerConfig } from "@/server/env";

/** Reports which server integrations are configured (names only, never values). */
export async function GET() {
  await connection();
  const missing = missingServerConfig();
  return Response.json({ ok: missing.length === 0, missing });
}
