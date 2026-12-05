import { describe, expect, it } from "vitest";
import { encodeWav, parseWav, speechRatio, splitOnSilence } from "@/server/audio/wav";

const RATE = 16000;

/** Tone with silent gaps every `gapEverySec`, to simulate pauses between phrases. */
function speechLike(seconds: number, gapEverySec = 6): Int16Array {
  const out = new Int16Array(seconds * RATE);
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    const inGap = t % gapEverySec > gapEverySec - 0.4;
    out[i] = inGap ? 0 : Math.round(Math.sin(2 * Math.PI * 220 * t) * 8000);
  }
  return out;
}

describe("wav", () => {
  it("round-trips PCM16 mono", () => {
    const samples = speechLike(2);
    const parsed = parseWav(encodeWav(samples, RATE));
    expect(parsed.sampleRate).toBe(RATE);
    expect(parsed.samples.length).toBe(samples.length);
    expect(parsed.durationSec).toBeCloseTo(2, 3);
  });

  it("rejects non-WAV input", () => {
    expect(() => parseWav(Buffer.from("definitely not audio, just some text padding here........"))).toThrow();
  });

  it("keeps short audio as a single chunk", () => {
    const audio = parseWav(encodeWav(speechLike(20), RATE));
    expect(splitOnSilence(audio, 25)).toHaveLength(1);
  });

  it("splits long audio into <=25s contiguous chunks without losing samples", () => {
    const samples = speechLike(118);
    const audio = parseWav(encodeWav(samples, RATE));
    const chunks = splitOnSilence(audio, 25);
    expect(chunks.length).toBeGreaterThanOrEqual(5);
    for (const c of chunks) expect(c.length / RATE).toBeLessThanOrEqual(25);
    expect(chunks.reduce((n, c) => n + c.length, 0)).toBe(samples.length);
  });

  it("cuts at a silent gap rather than mid-speech", () => {
    const audio = parseWav(encodeWav(speechLike(60), RATE));
    const [first] = splitOnSilence(audio, 25);
    const cutSec = first.length / RATE;
    expect(cutSec % 6).toBeGreaterThan(5.5); // inside the 0.4s gap at the end of each 6s phrase
  });

  it("detects silence", () => {
    const silent = parseWav(encodeWav(new Int16Array(RATE * 5), RATE));
    expect(speechRatio(silent)).toBe(0);
    expect(speechRatio(parseWav(encodeWav(speechLike(5), RATE)))).toBeGreaterThan(0.5);
  });
});
