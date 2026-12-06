import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { serverEnv } from "../env";

/**
 * Minimal Dodo Payments client (plain fetch, server only). The API key never
 * leaves the server. Docs: https://docs.dodopayments.com
 */

export function dodoConfigured(): boolean {
  const d = serverEnv.dodo;
  return Boolean(d.apiKey && d.webhookSecret && d.sprintProductId);
}

function baseUrl(): string {
  return serverEnv.dodo.environment === "live_mode" ? "https://live.dodopayments.com" : "https://test.dodopayments.com";
}

export class DodoError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function dodoFetch<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(`${baseUrl()}${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${serverEnv.dodo.apiKey}`,
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
    signal: AbortSignal.timeout(serverEnv.dodo.timeoutMs),
    cache: "no-store",
  });
  if (!res.ok) {
    // Log status and a short body only; never the key.
    const text = await res.text().catch(() => "");
    throw new DodoError(res.status, `Dodo ${init.method ?? "GET"} ${path} → ${res.status} ${text.slice(0, 200)}`);
  }
  return (await res.json()) as T;
}

/**
 * Verify a webhook per the Standard Webhooks spec used by Dodo:
 * HMAC-SHA256 over `${webhook-id}.${webhook-timestamp}.${rawBody}` with the
 * base64-decoded secret (after the `whsec_` prefix); header holds
 * space-separated `v1,<base64>` signatures. Rejects stale timestamps.
 */
export function verifyWebhook(
  rawBody: string,
  headers: { id: string | null; timestamp: string | null; signature: string | null },
  secret: string,
  nowSec = Math.floor(Date.now() / 1000),
  toleranceSec = 300,
): boolean {
  const { id, timestamp, signature } = headers;
  if (!id || !timestamp || !signature || !secret) return false;
  const ts = Number(timestamp);
  if (!Number.isInteger(ts) || Math.abs(nowSec - ts) > toleranceSec) return false;
  const key = Buffer.from(secret.startsWith("whsec_") ? secret.slice(6) : secret, "base64");
  const expected = createHmac("sha256", key).update(`${id}.${timestamp}.${rawBody}`).digest();
  return signature.split(" ").some((part) => {
    const [version, sig] = part.split(",", 2);
    if (version !== "v1" || !sig) return false;
    const given = Buffer.from(sig, "base64");
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}
