import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "./firebase-admin";
import { utcDay } from "./rate-limit";

export interface UsageEvent {
  uid: string | null;
  provider: string;
  operation: "questions" | "evaluation" | "conversation" | "transcription" | "tts";
  model: string;
  /** e.g. tokens, seconds or characters */
  units: Record<string, number>;
  costUsd: number;
  ok: boolean;
  latencyMs: number;
  cached?: boolean;
}

/**
 * Records API usage and estimated cost. Writes are best-effort and never block
 * or fail the user's request. Content (prompts, transcripts, audio) is never logged.
 */
export function recordUsage(event: UsageEvent): void {
  const day = utcDay();
  const cost = Number(event.costUsd.toFixed(6));
  console.info(
    `[usage] ${event.provider}/${event.operation} model=${event.model} ok=${event.ok} ` +
      `cost=$${cost} latency=${event.latencyMs}ms units=${JSON.stringify(event.units)}${event.cached ? " (cached)" : ""}`,
  );

  void (async () => {
    try {
      const db = adminDb();
      const batch = db.batch();
      batch.set(db.collection("usageLog").doc(), {
        ...event,
        costUsd: cost,
        day,
        at: FieldValue.serverTimestamp(),
      });
      batch.set(
        db.doc(`usageDaily/${day}`),
        {
          costUsd: FieldValue.increment(cost),
          [`calls.${event.operation}`]: FieldValue.increment(1),
          [`costByOperation.${event.operation}`]: FieldValue.increment(cost),
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true },
      );
      if (event.uid) {
        batch.set(
          db.doc(`users/${event.uid}/usage/${day}`),
          { costUsd: FieldValue.increment(cost) },
          { merge: true },
        );
      }
      await batch.commit();
    } catch (err) {
      console.warn("[usage] failed to record:", err instanceof Error ? err.message : err);
    }
  })();
}
