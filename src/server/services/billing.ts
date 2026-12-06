import "server-only";
import { FieldValue, Timestamp, type Transaction } from "firebase-admin/firestore";
import { SPRINT_OFFER, type PlanId } from "@/config/plans";
import { SITE } from "@/config/site";
import { serverEnv } from "../env";
import { adminDb } from "../firebase-admin";
import { ApiError } from "../http";
import { DodoError, dodoConfigured, dodoFetch } from "../payments/dodo";
import { refs } from "./store";

type PaidPlan = Exclude<PlanId, "free">;

/**
 * Plan entitlements. `grantPlan` is called only from a signature-verified
 * payment webhook (or an admin script), never from a browser-reachable route.
 * Buying again while active extends the current plan instead of resetting it.
 */
export async function grantPlanInTx(tx: Transaction, uid: string, plan: PaidPlan, days: number): Promise<Date> {
  const ref = refs.user(uid);
  const snap = await tx.get(ref);
  const current = snap.get("plan") as { id?: string; until?: Timestamp } | undefined;
  const now = Date.now();
  const from = current?.id === plan && current.until && current.until.toMillis() > now ? current.until.toMillis() : now;
  const until = new Date(from + days * 86_400_000);
  tx.set(ref, { plan: { id: plan, until: Timestamp.fromDate(until) } }, { merge: true });
  return until;
}

export async function grantPlan(uid: string, plan: PaidPlan, days: number): Promise<Date> {
  return adminDb().runTransaction((tx) => grantPlanInTx(tx, uid, plan, days));
}

/** Records only that the user wants a paid plan, and when. Nothing else is stored. */
export async function recordUpgradeInterest(uid: string, plan: PaidPlan): Promise<void> {
  await refs.user(uid).set({ upgradeInterest: { plan, at: FieldValue.serverTimestamp() } }, { merge: true });
}

export const paymentsEnabled = dodoConfigured;

const checkoutRef = (id: string) => adminDb().doc(`checkouts/${id}`);

/**
 * Starts a Dodo checkout for Interview Sprint. The price comes from the
 * product configured in Dodo (never from the browser). We keep a small
 * `checkouts/{id}` record (uid, plan, status) to match the payment webhook.
 */
export async function createSprintCheckout(uid: string): Promise<{ url: string; checkoutId: string }> {
  if (!dodoConfigured()) throw new ApiError(503, "payments_unavailable", "Payments aren't open yet. Tap “Notify me” and we'll tell you when they are.");
  const ref = adminDb().collection("checkouts").doc();
  await ref.set({ uid, plan: "sprint", days: SPRINT_OFFER.days, status: "pending", createdAt: FieldValue.serverTimestamp() });
  try {
    const res = await dodoFetch<{ session_id: string; checkout_url: string | null }>("/checkouts", {
      method: "POST",
      body: {
        product_cart: [{ product_id: serverEnv.dodo.sprintProductId, quantity: 1 }],
        return_url: `${SITE.url}/upgrade?checkout=${ref.id}`,
        metadata: { checkout_id: ref.id, uid },
      },
    });
    const url = res.checkout_url ?? "";
    let host = "";
    try {
      host = new URL(url).hostname;
    } catch {}
    if (!url.startsWith("https://") || !(host === "dodopayments.com" || host.endsWith(".dodopayments.com"))) {
      throw new DodoError(502, "unexpected checkout_url");
    }
    await ref.set({ sessionId: res.session_id }, { merge: true });
    return { url, checkoutId: ref.id };
  } catch (err) {
    console.warn("[billing] checkout failed:", err instanceof Error ? err.message : err);
    await ref.set({ status: "failed" }, { merge: true }).catch(() => {});
    throw new ApiError(502, "checkout_failed", "We couldn't open the payment page. Please try again in a minute.");
  }
}

export type CheckoutStatus = "pending" | "paid" | "failed" | "unknown";

export async function checkoutStatus(uid: string, id: string): Promise<CheckoutStatus> {
  if (!/^[A-Za-z0-9]{10,40}$/.test(id)) return "unknown";
  const snap = await checkoutRef(id).get();
  if (!snap.exists || snap.get("uid") !== uid) return "unknown";
  return (snap.get("status") as CheckoutStatus) ?? "unknown";
}

interface DodoPaymentData {
  payment_id?: string;
  status?: string;
  total_amount?: number;
  currency?: string;
  metadata?: Record<string, unknown> | null;
  product_cart?: { product_id?: string }[] | null;
}

/**
 * Fulfils a verified `payment.succeeded` webhook exactly once. Returns what
 * happened (for logs). Throws only for transient errors, so Dodo retries.
 */
export async function fulfilDodoPayment(event: { type?: string; data?: DodoPaymentData }): Promise<string> {
  if (event.type !== "payment.succeeded") return `ignored ${event.type ?? "unknown"}`;
  let data = event.data ?? {};
  const paymentId = typeof data.payment_id === "string" ? data.payment_id : "";
  if (!paymentId) return "ignored: no payment_id";

  // If the event didn't carry our metadata, read the payment from the API.
  if (!data.metadata?.checkout_id) {
    try {
      data = { ...data, ...(await dodoFetch<DodoPaymentData>(`/payments/${encodeURIComponent(paymentId)}`)) };
    } catch (err) {
      console.warn("[billing] payment lookup failed:", err instanceof Error ? err.message : err);
    }
  }
  const checkoutId = String(data.metadata?.checkout_id ?? "");
  if (!/^[A-Za-z0-9]{10,40}$/.test(checkoutId)) return "ignored: no checkout_id";
  if (data.product_cart?.length && !data.product_cart.some((p) => p.product_id === serverEnv.dodo.sprintProductId)) {
    return "ignored: different product";
  }

  const ref = checkoutRef(checkoutId);
  return adminDb().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return "ignored: unknown checkout";
    if (snap.get("status") === "paid") return "duplicate";
    const uid = snap.get("uid") as string;
    if (data.metadata?.uid && data.metadata.uid !== uid) return "ignored: uid mismatch";
    const until = await grantPlanInTx(tx, uid, "sprint", Number(snap.get("days")) || SPRINT_OFFER.days);
    tx.set(
      ref,
      {
        status: "paid",
        paymentId,
        amount: typeof data.total_amount === "number" ? data.total_amount : null,
        currency: typeof data.currency === "string" ? data.currency : null,
        paidAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
    return `granted sprint until ${until.toISOString()}`;
  });
}
