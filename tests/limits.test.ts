import { Timestamp } from "firebase-admin/firestore";
import { describe, expect, it } from "vitest";
import { formatResetIn } from "@/config/plans";
import { activePlan, effectiveWindow } from "@/server/rate-limit";

const H = 3_600_000;
const WIN = 5 * H;

describe("usage windows", () => {
  const now = 1_000 * H;

  it("reads a missing window as fresh", () => {
    expect(effectiveWindow(undefined, now, WIN)).toEqual({ start: null, sessions: 0, answers: 0, tts: 0, weekStart: null, weekSessions: 0 });
  });

  it("keeps counts inside an open window", () => {
    const w = effectiveWindow({ start: now - 2 * H, sessions: 2, answers: 5, tts: 3, weekStart: now - 2 * H, weekSessions: 6 }, now, WIN);
    expect(w).toMatchObject({ start: now - 2 * H, sessions: 2, answers: 5, weekSessions: 6 });
  });

  it("resets the window after it expires but keeps the week", () => {
    const w = effectiveWindow({ start: now - 6 * H, sessions: 2, answers: 9, tts: 1, weekStart: now - 30 * H, weekSessions: 7 }, now, WIN);
    expect(w).toMatchObject({ start: null, sessions: 0, answers: 0, tts: 0, weekStart: now - 30 * H, weekSessions: 7 });
  });

  it("resets the week after 7 days", () => {
    const w = effectiveWindow({ start: now - H, sessions: 1, weekStart: now - 8 * 24 * H, weekSessions: 8 }, now, WIN);
    expect(w).toMatchObject({ sessions: 1, weekStart: null, weekSessions: 0 });
  });

  it("ignores junk values", () => {
    const w = effectiveWindow({ start: now - H, sessions: -4, answers: "x" }, now, WIN);
    expect(w).toMatchObject({ sessions: 0, answers: 0 });
  });
});

describe("plans", () => {
  const now = Date.now();
  it("treats an active Sprint as sprint", () => {
    expect(activePlan({ id: "sprint", until: Timestamp.fromMillis(now + H) }, now)).toEqual({ id: "sprint", until: now + H });
  });
  it("falls back to free when expired, missing or unknown", () => {
    expect(activePlan({ id: "sprint", until: Timestamp.fromMillis(now - 1) }, now).id).toBe("free");
    expect(activePlan(undefined, now).id).toBe("free");
    expect(activePlan({ id: "pro", until: now + H }, now).id).toBe("free");
  });
});

describe("formatResetIn", () => {
  it("formats durations", () => {
    expect(formatResetIn(30_000)).toBe("1 m");
    expect(formatResetIn(45 * 60_000)).toBe("45 m");
    expect(formatResetIn(3 * H + 12 * 60_000)).toBe("3 h 12 m");
    expect(formatResetIn(2 * H)).toBe("2 h");
    expect(formatResetIn(52 * H)).toBe("2 d 4 h");
  });
});
