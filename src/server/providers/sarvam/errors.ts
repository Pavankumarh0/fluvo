import "server-only";
import { ProviderError, parseRetryAfter } from "../../retry";

/**
 * Maps Sarvam's documented error responses to ProviderErrors.
 * Body shape: {"error":{"message","code","request_id"}}.
 * Only 429 (rate), 500, 502, 503 are retryable. 402 (no credits) and
 * seat_budget_exhausted_error are never retried.
 */
export function mapSarvamError(provider: string, status: number, body: string, retryAfter: string | null): ProviderError {
  let code = "";
  let requestId = "";
  try {
    const parsed = JSON.parse(body) as { error?: { code?: string; request_id?: string } };
    code = parsed.error?.code ?? "";
    requestId = parsed.error?.request_id ?? "";
  } catch {
    /* non-JSON body */
  }
  const detail = `HTTP ${status} ${code} ${requestId ? `req=${requestId}` : ""}`.trim();
  const wait = parseRetryAfter(retryAfter);

  if (status === 402 || code === "insufficient_quota_error" || code === "seat_budget_exhausted_error") {
    return new ProviderError(provider, "no_credits", detail);
  }
  if (status === 403 || status === 401) return new ProviderError(provider, "auth", detail);
  if (status === 400 || status === 404 || status === 413 || status === 422) {
    return new ProviderError(provider, "bad_input", detail);
  }
  if (status === 429) return new ProviderError(provider, "rate_limited", detail, wait);
  return new ProviderError(provider, "overloaded", detail, wait);
}
