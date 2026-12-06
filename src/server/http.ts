import "server-only";
import { connection } from "next/server";
import { ZodError } from "zod";
import { ProviderError } from "./retry";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public retryable = false,
  ) {
    super(message);
  }
}

export const errors = {
  unauthorized: () => new ApiError(401, "unauthorized", "Please sign in again."),
  notFound: (what = "Resource") => new ApiError(404, "not_found", `${what} not found.`),
  badRequest: (message: string, code = "bad_request") => new ApiError(400, code, message),
  rateLimited: (message = "You're going a bit fast. Please wait a moment and try again.") =>
    new ApiError(429, "rate_limited", message, true),
  quota: (message: string) => new ApiError(429, "limit_reached", message),
  budget: (message: string) => new ApiError(429, "busy", message),
  notConfigured: (what: string) =>
    new ApiError(503, "not_configured", `${what} is not configured on the server yet.`),
};

function toResponse(err: unknown): Response {
  if (err instanceof ApiError) {
    return Response.json(
      { error: { code: err.code, message: err.message, retryable: err.retryable } },
      { status: err.status },
    );
  }
  if (err instanceof ZodError) {
    return Response.json(
      { error: { code: "invalid_request", message: "Some request fields are invalid.", retryable: false } },
      { status: 400 },
    );
  }
  if (err instanceof ProviderError) {
    // Provider failures are mapped to friendly, non-leaky messages.
    const status = err.kind === "rate_limited" ? 429 : err.kind === "bad_input" ? 422 : 503;
    return Response.json(
      { error: { code: `provider_${err.kind}`, message: err.userMessage, retryable: err.retryable } },
      { status },
    );
  }
  const msg = err instanceof Error ? err.message : String(err);
  // Log the message only — never request bodies, audio or credentials.
  console.error("[api] unhandled error:", msg);
  if (/invalid_grant|UNAUTHENTICATED|PERMISSION_DENIED|private key|credential|DECODER routines/i.test(msg)) {
    // Almost always a bad/mismatched service-account key in the deployment's env vars.
    return Response.json(
      {
        error: {
          code: "not_configured",
          message: "The server can't reach the database (Firebase Admin credentials rejected). Check FIREBASE_* env vars and redeploy.",
          retryable: false,
        },
      },
      { status: 503 },
    );
  }
  return Response.json(
    { error: { code: "internal", message: "Something went wrong on our side. Please try again.", retryable: true } },
    { status: 500 },
  );
}

/** Wrap a route handler so every thrown error becomes a consistent JSON response. */
export function handler<Args extends unknown[]>(fn: (...args: Args) => Promise<Response>) {
  return async (...args: Args): Promise<Response> => {
    // All API routes are per-user and request-time only; opt out of prerendering
    // up front so Next's internal bail-out signal never reaches the catch below.
    await connection();
    try {
      return await fn(...args);
    } catch (err) {
      return toResponse(err);
    }
  };
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw errors.badRequest("Request body must be valid JSON.");
  }
}
