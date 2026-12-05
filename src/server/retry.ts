import "server-only";

export type ProviderErrorKind =
  | "rate_limited" // transient: back off and retry
  | "overloaded" // transient 5xx
  | "timeout"
  | "network"
  | "no_credits" // 402 / insufficient quota — never retried
  | "auth" // bad key — never retried
  | "bad_input" // 400/422 — never retried
  | "bad_output" // model returned something unusable
  | "not_configured";

const RETRYABLE: ProviderErrorKind[] = ["rate_limited", "overloaded", "timeout", "network"];

const USER_MESSAGES: Record<ProviderErrorKind, string> = {
  rate_limited: "Our AI service is busy right now. Please try again in a minute.",
  overloaded: "Our AI service is temporarily unavailable. Please try again shortly.",
  timeout: "That took too long. Please try again.",
  network: "We couldn't reach our AI service. Please try again.",
  no_credits: "Practice is paused because the service has run out of AI credits. Please try again later.",
  auth: "The AI service is misconfigured. Please contact support.",
  bad_input: "We couldn't process that audio or text. Please try recording again.",
  bad_output: "We received an unexpected response from the AI. Please try again.",
  not_configured: "This feature isn't set up on the server yet.",
};

export class ProviderError extends Error {
  public readonly retryable: boolean;
  public readonly userMessage: string;
  constructor(
    public readonly provider: string,
    public readonly kind: ProviderErrorKind,
    detail: string,
    public readonly retryAfterMs?: number,
    userMessage?: string,
  ) {
    super(`[${provider}] ${kind}: ${detail}`);
    this.retryable = RETRYABLE.includes(kind);
    this.userMessage = userMessage ?? USER_MESSAGES[kind];
  }
}

export function parseRetryAfter(header: string | null): number | undefined {
  if (!header) return undefined;
  const secs = Number(header);
  if (Number.isFinite(secs)) return Math.min(secs * 1000, 30_000);
  const date = Date.parse(header);
  if (!Number.isNaN(date)) return Math.min(Math.max(date - Date.now(), 0), 30_000);
  return undefined;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Exponential backoff with full jitter. Only ProviderErrors flagged retryable
 * are retried; credit/auth/input errors fail immediately.
 */
export async function withRetry<T>(
  fn: (attempt: number) => Promise<T>,
  opts: { retries?: number; baseMs?: number; maxMs?: number; label?: string } = {},
): Promise<T> {
  const { retries = 3, baseMs = 600, maxMs = 8000, label = "provider" } = opts;
  let attempt = 0;
  for (;;) {
    try {
      return await fn(attempt);
    } catch (err) {
      const retryable = err instanceof ProviderError && err.retryable;
      if (!retryable || attempt >= retries) throw err;
      const backoff = Math.min(maxMs, baseMs * 2 ** attempt);
      const wait = Math.max(err.retryAfterMs ?? 0, Math.random() * backoff);
      console.warn(`[retry] ${label} attempt ${attempt + 1} failed (${err.kind}); retrying in ${Math.round(wait)}ms`);
      await sleep(wait);
      attempt++;
    }
  }
}

/** fetch with a hard timeout that maps network failures to ProviderErrors. */
export async function fetchWithTimeout(
  provider: string,
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  try {
    return await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  } catch (err) {
    const name = err instanceof Error ? err.name : "";
    if (name === "TimeoutError" || name === "AbortError") {
      throw new ProviderError(provider, "timeout", `request exceeded ${timeoutMs}ms`);
    }
    throw new ProviderError(provider, "network", err instanceof Error ? err.message : "network failure");
  }
}
