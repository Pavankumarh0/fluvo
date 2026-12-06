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

const FRIEND_UID = "e2e-test-friend";

async function cleanup() {
  const db = adminDb();
  for (const uid of [UID, FRIEND_UID]) {
    for (const col of ["referralCodes", "shares"]) {
      const docs = await db.collection(col).where("uid", "==", uid).get().catch(() => null);
      await Promise.all(docs?.docs.map((d) => d.ref.delete()) ?? []);
    }
    await db.recursiveDelete(db.doc(`users/${uid}`)).catch(() => {});
    await adminAuth().deleteUser(uid).catch(() => {});
  }
}

async function idTokenFor(uid: string, name: string): Promise<string> {
  const custom = await adminAuth().createCustomToken(uid, { name });
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token: custom, returnSecureToken: true }),
  });
  return (await json<{ idToken: string }>(res)).idToken;
}

describe.skipIf(!up || !API_KEY)(`E2E journey against ${BASE}`, () => {
  beforeAll(async () => {
    await cleanup();
    token = await idTokenFor(UID, "E2E Tester");
  });
  afterAll(cleanup);

  it("rejects requests without a token", async () => {
    expect((await fetch(`${BASE}/api/profile`)).status).toBe(401);
  });

  it("serves every page route", async () => {
    for (const p of ["/", "/welcome", "/signin", "/onboarding", "/home", "/practice/new", "/history", "/progress", "/profile", "/upgrade"]) {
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
    // The journey below makes more calls than Free allows in one window; test as a Sprint user.
    await adminDb().doc(`users/${UID}`).set({ plan: { id: "sprint", until: new Date(Date.now() + 86_400_000) } }, { merge: true });
    expect((await json<{ usage: { plan: string } }>(await call("/api/usage"))).usage.plan).toBe("sprint");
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

  it("runs a live adaptive interview: follow-ups build on what was said", async () => {
    type Q = { id: string; text: string; followUpOf?: string };
    type Next = { action: "follow_up" | "next" | "end"; text: string; question: Q | null; audio: string[] | null };
    const { session } = await json<{ session: { id: string; questions: Q[] } }>(
      await call("/api/sessions", { method: "POST", body: JSON.stringify({ role: "customer_support", interviewType: "mixed", questionCount: 3 }) }),
    );
    // A vague first answer (a real interviewer would dig in), then fuller ones.
    const answers = [
      "I am a hard worker and very good with people. In college I handled some problems for students and it went well.",
      "In my final year I volunteered at the college help desk. One student was angry because his hall ticket was missing. I listened, checked the records with the office and got a duplicate printed within an hour. He thanked me later.",
      "I stay calm by writing down each request and handling the most urgent one first. During our college fest I managed about twenty volunteer requests a day this way.",
      "I would apologise, understand the exact problem, explain clearly what I can do, and follow up until it is solved.",
      "I want to grow in customer support, learn the product deeply and later lead a small team.",
    ];
    let q: Q | null = session.questions[0];
    const actions: string[] = [];
    let followUps = 0;
    for (let turn = 0; q && turn < 10; turn++) {
      const wav = await ttsWav16k(answers[Math.min(turn, answers.length - 1)]);
      const form = new FormData();
      form.set("sessionId", session.id);
      form.set("questionId", q.id);
      form.set("converse", "1");
      form.set("audio", new Blob([new Uint8Array(wav)], { type: "audio/wav" }), "answer.wav");
      const started = Date.now();
      const res = await json<{ attempt: { transcript: string }; next: Next | null }>(await call("/api/answers", { method: "POST", body: form }));
      const ms = Date.now() - started;
      expect(res.next, "interviewer reply").toBeTruthy();
      const next = res.next!;
      console.log(`[live] Q: ${q.text}
[live] A: ${res.attempt.transcript}
[live] -> ${next.action} (${ms} ms, audio ${next.audio ? next.audio.map((a) => Math.round((a.length * 0.75) / 1024) + " KB").join(" + ") : "none"}): ${next.text}`);
      expect(next.text.length).toBeGreaterThan(5);
      expect(next.audio?.length, "reply audio").toBeGreaterThan(0);
      actions.push(next.action);
      if (next.action === "follow_up") {
        followUps++;
        expect(next.question?.followUpOf).toBeTruthy();
        expect(next.text).toContain(next.question!.text);
      }
      if (next.action === "end") expect(next.question).toBeNull();
      q = next.question;
    }
    expect(actions.at(-1)).toBe("end");
    expect(followUps).toBeGreaterThan(0);
    // Follow-ups are stored on the session, so they're scored and shown in the summary.
    const detail = await json<{ session: { questions: Q[] } }>(await call(`/api/sessions/${session.id}`));
    expect(detail.session.questions.filter((x) => x.followUpOf).length).toBe(followUps);
  }, 240_000);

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

  it("shares a public score card with no private details", async () => {
    const first = await json<{ shareId: string }>(await call(`/api/sessions/${sessionId}/share`, { method: "POST", body: "{}" }));
    const again = await json<{ shareId: string }>(await call(`/api/sessions/${sessionId}/share`, { method: "POST", body: "{}" }));
    expect(again.shareId).toBe(first.shareId); // idempotent
    const page = await fetch(`${BASE}/share/${first.shareId}`);
    expect(page.status).toBe(200);
    const html = await page.text();
    expect(html).toMatch(/out of 100|Can you beat it/);
    expect(html).toContain("noindex");
    expect(html).not.toContain("E2E Tester");
    const ogUrl = /<meta property="og:image" content="([^"]+)"/.exec(html)?.[1];
    expect(ogUrl).toBeTruthy();
    const ogPath = new URL(ogUrl!.replace(/&amp;/g, "&"));
    const og = await fetch(`${BASE}${ogPath.pathname}${ogPath.search}`);
    expect(og.status).toBe(200);
    expect(og.headers.get("content-type")).toContain("image/png");
    const card = await fetch(`${BASE}/share/${first.shareId}/card`);
    expect(card.status).toBe(200);
    expect(card.headers.get("content-type")).toContain("image/png");
    // Unknown cards render the not-found page (streamed, so the status can be 200) with no score.
    const missing = await (await fetch(`${BASE}/share/doesnotexist123`)).text();
    expect(missing).not.toContain("out of 100");
    expect(missing).not.toContain("Can you beat it");
    // Someone else can't share my session.
    const other = await idTokenFor(FRIEND_UID, "E2E Friend");
    const res = await fetch(`${BASE}/api/sessions/${sessionId}/share`, { method: "POST", headers: { Authorization: `Bearer ${other}` } });
    expect(res.status).toBe(404);
  }, 60_000);

  it("rewards both people once an invited friend finishes a first call", async () => {
    type Ref = { referral: { code: string; joined: number; rewarded: number; bonusSessions: number } };
    await new Promise((r) => setTimeout(r, 61_000)); // let the per-minute burst limit from the live interview reset
    const mine = await json<Ref>(await call("/api/referrals"));
    expect(mine.referral.code).toMatch(/^[A-Z2-9]{6}$/);
    expect((await json<Ref>(await call("/api/referrals"))).referral.code).toBe(mine.referral.code); // stable
    const own = await json<{ result: string }>(await call("/api/referrals/claim", { method: "POST", body: JSON.stringify({ code: mine.referral.code }) }));
    expect(own.result).toBe("own_code");

    const friend = await idTokenFor(FRIEND_UID, "E2E Friend");
    const as = (path: string, init: RequestInit = {}) =>
      fetch(`${BASE}${path}`, { ...init, headers: { Authorization: `Bearer ${friend}`, "Content-Type": "application/json", ...init.headers } });
    await json(await as("/api/profile")); // first load creates the friend's profile
    await json(await as("/api/profile", { method: "PATCH", body: JSON.stringify({ role: "customer_support", experience: "fresher", difficulty: "grammar", onboarded: true }) }));
    const bad = await json<{ result: string }>(await as("/api/referrals/claim", { method: "POST", body: JSON.stringify({ code: "ZZZZZZ" }) }));
    expect(bad.result).toBe("invalid");
    const linked = await json<{ result: string }>(await as("/api/referrals/claim", { method: "POST", body: JSON.stringify({ code: mine.referral.code.toLowerCase() }) }));
    expect(linked.result).toBe("linked");
    const twice = await json<{ result: string }>(await as("/api/referrals/claim", { method: "POST", body: JSON.stringify({ code: mine.referral.code }) }));
    expect(twice.result).toBe("already");

    // An empty session doesn't count; one with an answer does.
    const { session: empty } = await json<{ session: { id: string } }>(await as("/api/sessions", { method: "POST", body: JSON.stringify({ role: "customer_support", interviewType: "hr", questionCount: 3 }) }));
    await json(await as(`/api/sessions/${empty.id}/complete`, { method: "POST", body: "{}" }));
    expect((await json<Ref>(await call("/api/referrals"))).referral.rewarded).toBe(0);

    const { session: real } = await json<{ session: { id: string; questions: { id: string }[] } }>(
      await as("/api/sessions", { method: "POST", body: JSON.stringify({ role: "customer_support", interviewType: "hr", questionCount: 3 }) }),
    );
    await adminDb().doc(`users/${FRIEND_UID}/sessions/${real.id}/attempts/a1`).set({ questionId: real.questions[0].id, transcript: "test", createdAt: new Date() });
    await json(await as(`/api/sessions/${real.id}/complete`, { method: "POST", body: "{}" }));
    await json(await as(`/api/sessions/${real.id}/complete`, { method: "POST", body: "{}" })); // no double reward

    const after = await json<Ref>(await call("/api/referrals"));
    expect(after.referral.joined).toBe(1);
    expect(after.referral.rewarded).toBe(1);
    expect(after.referral.bonusSessions).toBe(mine.referral.bonusSessions + 3);
    const usage = await json<{ usage: { bonusSessions: number } }>(await as("/api/usage"));
    expect(usage.usage.bonusSessions).toBe(2);
  }, 150_000);

  it("enforces usage windows: limit with reset time, bonus fallback, rolling reset, upgrade interest", async () => {
    type Usage = {
      usage: {
        plan: string;
        window: { hours: number; resetsAt: string | null; limits: { sessions: number }; used: { sessions: number } };
        weekly: { limit: number; used: number; resetsAt: string | null };
        bonusSessions: number;
        upgradeInterest: boolean;
      };
    };
    const friend = await idTokenFor(FRIEND_UID, "E2E Friend");
    const as = (path: string, init: RequestInit = {}) =>
      fetch(`${BASE}${path}`, { ...init, headers: { Authorization: `Bearer ${friend}`, "Content-Type": "application/json", ...init.headers } });
    const start = () => as("/api/sessions", { method: "POST", body: JSON.stringify({ role: "customer_support", interviewType: "hr", questionCount: 3 }) });
    const profileRef = adminDb().doc(`users/${FRIEND_UID}`);

    // The friend (Free) used both calls of this window in the referral test.
    await profileRef.set({ bonusSessions: 0 }, { merge: true });
    const before = await json<Usage>(await as("/api/usage"));
    expect(before.usage.plan).toBe("free");
    expect(before.usage.window.used.sessions).toBe(before.usage.window.limits.sessions);
    expect(before.usage.weekly.used).toBe(2);
    const resetsIn = new Date(before.usage.window.resetsAt ?? 0).getTime() - Date.now();
    expect(resetsIn).toBeGreaterThan(before.usage.window.hours * 3_600_000 - 10 * 60_000);

    const blocked = await start();
    expect(blocked.status).toBe(429);
    const body = (await blocked.json()) as { error: { code: string; message: string } };
    expect(body.error.code).toBe("limit_reached");
    expect(body.error.message).toMatch(/Resets in \d+ h/);
    expect(body.error.message).toContain("Upgrade");

    // A bonus call is spent once the window is full.
    await profileRef.set({ bonusSessions: 1 }, { merge: true });
    expect((await start()).status).toBe(201);
    expect((await json<Usage>(await as("/api/usage"))).usage.bonusSessions).toBe(0);

    // When the window has expired, the next call opens a fresh one; the week keeps counting.
    await adminDb().doc(`users/${FRIEND_UID}/usage/window`).set({ start: Date.now() - 6 * 3_600_000 }, { merge: true });
    expect((await start()).status).toBe(201);
    const fresh = await json<Usage>(await as("/api/usage"));
    expect(fresh.usage.window.used.sessions).toBe(1);
    expect(fresh.usage.weekly.used).toBe(3);

    // Upgrade: interest is recorded; arbitrary plans are refused.
    expect((await as("/api/upgrade/interest", { method: "POST", body: JSON.stringify({ plan: "pro" }) })).status).toBe(400);
    await json(await as("/api/upgrade/interest", { method: "POST", body: JSON.stringify({ plan: "sprint" }) }));
    expect((await json<Usage>(await as("/api/usage"))).usage.upgradeInterest).toBe(true);
    expect((await profileRef.get()).get("plan")).toBeUndefined(); // asking never grants a plan

    // Payments: unsigned webhooks are refused and never grant a plan.
    const forged = await fetch(`${BASE}/api/webhooks/dodo`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "webhook-id": "msg_x", "webhook-timestamp": String(Math.floor(Date.now() / 1000)), "webhook-signature": "v1,AAAA" },
      body: JSON.stringify({ type: "payment.succeeded", data: { payment_id: "pay_x", metadata: { checkout_id: "abcdefghijkl", uid: FRIEND_UID } } }),
    });
    expect(forged.status).toBe(401);
    expect((await profileRef.get()).get("plan")).toBeUndefined();
    if (!(await json<{ usage: { paymentsLive: boolean } }>(await as("/api/usage"))).usage.paymentsLive) {
      const res = await as("/api/upgrade/checkout", { method: "POST", body: "{}" });
      expect(res.status).toBe(503);
    }
  }, 60_000);
});
