import { connection } from "next/server";
import { serverEnv } from "@/server/env";
import { verifyWebhook } from "@/server/payments/dodo";
import { fulfilDodoPayment } from "@/server/services/billing";

/**
 * Dodo Payments webhook. Only signature-verified events are processed, and
 * only `payment.succeeded` grants a plan (once per checkout). Non-2xx makes
 * Dodo retry, so we return 500 only for transient failures.
 */
export async function POST(req: Request): Promise<Response> {
  await connection();
  const raw = await req.text();
  const ok = verifyWebhook(
    raw,
    {
      id: req.headers.get("webhook-id"),
      timestamp: req.headers.get("webhook-timestamp"),
      signature: req.headers.get("webhook-signature"),
    },
    serverEnv.dodo.webhookSecret,
  );
  if (!ok) return Response.json({ error: "invalid signature" }, { status: 401 });

  let event: { type?: string; data?: Record<string, unknown> };
  try {
    event = JSON.parse(raw);
  } catch {
    return Response.json({ error: "invalid json" }, { status: 400 });
  }
  try {
    const result = await fulfilDodoPayment(event);
    console.info(`[webhook] dodo ${req.headers.get("webhook-id")}: ${result}`);
    return Response.json({ ok: true });
  } catch (err) {
    console.error("[webhook] dodo fulfilment failed:", err instanceof Error ? err.message : err);
    return Response.json({ error: "retry" }, { status: 500 });
  }
}
