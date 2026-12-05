import "server-only";
import { adminAuth } from "./firebase-admin";
import { ApiError, errors } from "./http";
import { checkBurstLimit } from "./rate-limit";

export interface AuthedUser {
  uid: string;
  name: string | null;
}

/**
 * Verifies the Firebase ID token in the Authorization header and applies the
 * per-user burst rate limit. Every private API route calls this first.
 */
export async function requireUser(req: Request): Promise<AuthedUser> {
  const header = req.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match) throw errors.unauthorized();

  let decoded;
  try {
    decoded = await adminAuth().verifyIdToken(match[1]);
  } catch (err) {
    if (err instanceof ApiError) throw err; // e.g. Firebase Admin not configured
    throw errors.unauthorized();
  }
  checkBurstLimit(decoded.uid);
  return { uid: decoded.uid, name: (decoded.name as string | undefined) ?? null };
}
