/**
 * End-to-end API journey against a RUNNING app (default http://localhost:3000,
 * override with E2E_BASE_URL). Uses a dedicated test user minted with a
 * server-side custom token — no Google sign-in needed. Makes real (cheap)
 * OpenAI + Sarvam calls. Run: npm run test:integration
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { parseWav, encodeWav } from "@/server/audio/wav";
import { serverEnv } from "@/server/env";
import { adminAuth, adminDb } from "@/server/firebase-admin";

const BASE = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const UID = "e2e-test-user";
const API_KEY = process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "";

async function serverUp(): Promise<boolean> {
  try {
    return (await fetch(`${BASE}/api/health`)).ok;
  } catch {
    return false;
  }
}
const up = await serverUp();

let token = "";
const call = async (path: string, init: RequestInit = {}) => {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, ...(init.body && typeof init.body === "string" ? { "Content-Type": "application/json" } : {}), ...init.headers },
  });
  return res;
};
const json = async <T,>(res: Response): Promise<T> => {
  const text = await res.text();
  if (!res.ok) throw new Error(`${res.status} ${text.slice(0, 300)}`);
  return JSON.parse(text) as T;
};

async function ttsWav16k(text: string): Promise<Buffer> {
  const res = await fetch(`${serverEnv.sarvam.baseUrl}/text-to-speech`, {
    method: "POST",
    headers: { "api-subscription-key": serverEnv.sarvam.apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      text,
      language_code: serverEnv.sarvam.ttsLanguage,
      model: serverEnv.sarvam.ttsModel,
      speaker: serverEnv.sarvam.ttsSpeaker,
      speech_sample_rate: 16000,
      output_audio_codec: "wav",
    }),
  });
  if (!res.ok) throw new Error(`TTS ${res.status}`);
  const wav = Buffer.from(((await res.json()) as { audios: string[] }).audios[0], "base64");
  const clip = parseWav(wav); // normalise to our own PCM16 WAV
  return encodeWav(clip.samples, clip.sampleRate);
}

async function cleanup() {
  const db = adminDb();
  await db.recursiveDelete(db.doc(`users/${UID}`)).catch(() => {});
  await adminAuth().deleteUser(UID).catch(() => {});
}

describe.skipIf(!up || !API_KEY)(`E2E journey against ${BASE}`, () => {
  beforeAll(async () => {
    await cleanup();
    const custom = await adminAuth().createCustomToken(UID, { name: "E2E Tester" });
    const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: custom, returnSecureToken: true }),
    });
    token = (await json<{ idToken: string }>(res)).idToken;
  });
  afterAll(cleanup);

  it("rejects requests without a token", async () => {
    expect((await fetch(`${BASE}/api/profile`)).status).toBe(401);
  });

  it("serves every page route", async () => {
    for (const p of ["/", "/welcome", "/signin", "/onboarding", "/home", "/practice/new", "/history", "/progress", "/profile"]) {
      const res = await fetch(`${BASE}${p}`);
      expect(res.status, p).toBe(200);
    }
  });

  let sessionId = "";
  let questionId = "";
  let attemptId = "";

  it("creates a profile on first load, not yet onboarded", async () => {
    const { profile } = await json<{ profile: { onboarded: boolean } }>(await call("/api/profile"));
    expect(profile.onboarded).toBe(false);
  });

  it("completes onboarding", async () => {
    const { profile } = await json<{ profile: { onboarded: boolean; role: string } }>(
      await call("/api/profile", {
        method: "PATCH",
        body: JSON.stringify({ role: "customer_support", experience: "fresher", difficulty: "grammar", onboarded: true }),
      }),
    );
    expect(profile.onboarded).toBe(true);
    expect(profile.role).toBe("customer_support");
  });

  it("creates a practice session with questions", async () => {
    const { session } = await json<{ session: { id: string; questions: { id: string; text: string }[] } }>(
      await call("/api/sessions", { method: "POST", body: JSON.stringify({ role: "customer_support", interviewType: "hr", questionCount: 3 }) }),
    );
    expect(session.questions.length).toBe(3);
    sessionId = session.id;
    questionId = session.questions[0].id;
    console.log(`[e2e] Q1: ${session.questions[0].text}`);
  });

  it("reads a question aloud (TTS, then cached)", async () => {
    const body = JSON.stringify({ kind: "question", sessionId, questionId });
    const first = await call("/api/tts", { method: "POST", body });
    expect(first.status, await first.clone().text().catch(() => "")).toBe(200);
    expect((await first.arrayBuffer()).byteLength).toBeGreaterThan(1000);
    const second = await call("/api/tts", { method: "POST", body });
    expect(second.headers.get("X-Audio-Cache")).toBe("hit");
  });

  it("speaks interviewer lines (allowlisted, cached)", async () => {
    const body = JSON.stringify({ kind: "line", sessionId, lineId: "intro" });
    const first = await call("/api/tts", { method: "POST", body });
    expect(first.status, await first.clone().text().catch(() => "")).toBe(200);
    expect((await first.arrayBuffer()).byteLength).toBeGreaterThan(1000);
    expect((await call("/api/tts", { method: "POST", body })).headers.get("X-Audio-Cache")).toBe("hit");
    // Free text / unknown lines are rejected.
    const bad = await call("/api/tts", { method: "POST", body: JSON.stringify({ kind: "line", sessionId, lineId: "say anything" }) });
    expect(bad.status).toBe(400);
  });

  it("submits a spoken answer (STT)", async () => {
    const wav = await ttsWav16k(
      "Thank you for the opportunity. I recently completed my B Com degree. I enjoy talking with people and solving their problems patiently, so customer support is a great fit for me.",
    );
    const form = new FormData();
    form.set("sessionId", sessionId);
    form.set("questionId", questionId);
    form.set("audio", new Blob([new Uint8Array(wav)], { type: "audio/wav" }), "answer.wav");
    const { attempt } = await json<{ attempt: { id: string; transcript: string } }>(await call("/api/answers", { method: "POST", body: form }));
    console.log(`[e2e] transcript: ${attempt.transcript}`);
    expect(attempt.transcript.toLowerCase()).toContain("customer");
    attemptId = attempt.id;
  });

  it("evaluates the answer (OpenAI)", async () => {
    const { attempt } = await json<{ attempt: { status: string; evaluation: { overall: number; improvedAnswer: string } } }>(
      await call(`/api/answers/${attemptId}/evaluate`, { method: "POST", body: JSON.stringify({ sessionId }) }),
    );
    console.log(`[e2e] overall=${attempt.evaluation.overall}`);
    expect(attempt.status).toBe("evaluated");
    expect(attempt.evaluation.overall).toBeGreaterThan(0);
    expect(attempt.evaluation.improvedAnswer.length).toBeGreaterThan(40);
  });

  it("completes the session and shows it in history, progress and usage", async () => {
    await json(await call(`/api/sessions/${sessionId}/complete`, { method: "POST", body: "{}" }));
    const { session } = await json<{ session: { attempts?: unknown[] } }>(await call(`/api/sessions/${sessionId}`));
    expect(session).toBeTruthy();
    const { sessions } = await json<{ sessions: { id: string }[] }>(await call("/api/sessions"));
    expect(sessions.map((s) => s.id)).toContain(sessionId);
    expect((await call("/api/progress")).status).toBe(200);
    expect((await call("/api/usage")).status).toBe(200);
    expect((await call(`/api/answers/${attemptId}/audio?sessionId=${sessionId}`)).status).toBeLessThan(500);
  });
});
