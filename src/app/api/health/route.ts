import { connection } from "next/server";
import { missingServerConfig } from "@/server/env";
import { adminAuth, adminDb } from "@/server/firebase-admin";

/**
 * Reports which server integrations are configured (names only, never values).
 * `?deep=1` additionally exercises Firebase Admin (Firestore read + Auth) and
 * reports the error code if it fails.
 */
export async function GET(req: Request) {
  await connection();
  const missing = missingServerConfig();
  const body: Record<string, unknown> = { ok: missing.length === 0, missing };

  if (new URL(req.url).searchParams.get("deep") === "1") {
    const check = async (fn: () => Promise<unknown>) => {
      try {
        await fn();
        return "ok";
      } catch (err) {
        const code = (err as { code?: string | number })?.code ?? "";
        return `failed: ${code} ${err instanceof Error ? err.message.slice(0, 160) : ""}`.trim();
      }
    };
    body.firestore = await check(() => adminDb().doc("_healthcheck/ping").get());
    body.auth = await check(() => adminAuth().listUsers(1));
    body.ok = body.ok && body.firestore === "ok" && body.auth === "ok";
  }
  return Response.json(body);
}
