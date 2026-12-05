import { describe, expect, it, vi } from "vitest";
import { mapSarvamError } from "@/server/providers/sarvam/errors";
import { ProviderError, withRetry } from "@/server/retry";

describe("Sarvam error mapping", () => {
  const body = (code: string) => JSON.stringify({ error: { message: "x", code, request_id: "r1" } });

  it("never retries insufficient credits", () => {
    const e = mapSarvamError("sarvam", 402, body("insufficient_quota_error"), null);
    expect(e.kind).toBe("no_credits");
    expect(e.retryable).toBe(false);
  });
  it("treats seat budget exhaustion as no credits even on 429", () => {
    expect(mapSarvamError("sarvam", 429, body("seat_budget_exhausted_error"), null).kind).toBe("no_credits");
  });
  it("retries rate limits and honours Retry-After", () => {
    const e = mapSarvamError("sarvam", 429, body("rate_limit_exceeded_error"), "2");
    expect(e.retryable).toBe(true);
    expect(e.retryAfterMs).toBe(2000);
  });
  it("retries 503 overload", () => {
    expect(mapSarvamError("sarvam", 503, body("model_overloaded"), null).retryable).toBe(true);
  });
  it("maps 403 to auth and 400 to bad input (not retried)", () => {
    expect(mapSarvamError("sarvam", 403, body("invalid_api_key_error"), null).kind).toBe("auth");
    expect(mapSarvamError("sarvam", 400, body("invalid_request_error"), null).retryable).toBe(false);
  });
});

describe("withRetry", () => {
  it("retries transient errors then succeeds", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    let calls = 0;
    const result = await withRetry(
      async () => {
        calls++;
        if (calls < 3) throw new ProviderError("t", "overloaded", "busy");
        return "ok";
      },
      { retries: 3, baseMs: 1, maxMs: 2 },
    );
    expect(result).toBe("ok");
    expect(calls).toBe(3);
  });

  it("does not retry non-retryable errors", async () => {
    let calls = 0;
    await expect(
      withRetry(async () => {
        calls++;
        throw new ProviderError("t", "no_credits", "empty");
      }),
    ).rejects.toBeInstanceOf(ProviderError);
    expect(calls).toBe(1);
  });
});
