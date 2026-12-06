import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyWebhook } from "@/server/payments/dodo";

const key = Buffer.from("test-secret-key-for-unit-tests-only");
const secret = `whsec_${key.toString("base64")}`;
const body = JSON.stringify({ type: "payment.succeeded", data: { payment_id: "pay_1", metadata: { checkout_id: "abc" } } });
const now = 1_800_000_000;
const sign = (id: string, ts: number, raw: string) => `v1,${createHmac("sha256", key).update(`${id}.${ts}.${raw}`).digest("base64")}`;

describe("Dodo webhook verification (Standard Webhooks)", () => {
  it("accepts a correctly signed event", () => {
    expect(verifyWebhook(body, { id: "msg_1", timestamp: String(now), signature: sign("msg_1", now, body) }, secret, now)).toBe(true);
  });
  it("accepts when any of several signatures matches", () => {
    const sig = `v1,AAAA ${sign("msg_1", now, body)}`;
    expect(verifyWebhook(body, { id: "msg_1", timestamp: String(now), signature: sig }, secret, now)).toBe(true);
  });
  it("rejects a tampered body, wrong id, stale timestamp, missing headers or empty secret", () => {
    const sig = sign("msg_1", now, body);
    expect(verifyWebhook(body.replace("pay_1", "pay_2"), { id: "msg_1", timestamp: String(now), signature: sig }, secret, now)).toBe(false);
    expect(verifyWebhook(body, { id: "msg_2", timestamp: String(now), signature: sig }, secret, now)).toBe(false);
    expect(verifyWebhook(body, { id: "msg_1", timestamp: String(now), signature: sig }, secret, now + 301)).toBe(false);
    expect(verifyWebhook(body, { id: null, timestamp: String(now), signature: sig }, secret, now)).toBe(false);
    expect(verifyWebhook(body, { id: "msg_1", timestamp: String(now), signature: sig }, "", now)).toBe(false);
    expect(verifyWebhook(body, { id: "msg_1", timestamp: String(now), signature: sig.replace("v1,", "v2,") }, secret, now)).toBe(false);
  });
});
