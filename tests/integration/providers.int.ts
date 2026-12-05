/**
 * Live provider checks. These make REAL API calls (fractions of a cent each).
 * Run with: npm run test:integration   (reads .env.local)
 */
import { describe, expect, it } from "vitest";
import { encodeWav, parseWav } from "@/server/audio/wav";
import { serverEnv } from "@/server/env";
import { OpenAiProvider } from "@/server/providers/llm/openai";
import { SarvamSttProvider } from "@/server/providers/stt/sarvam";
import { SarvamTtsProvider } from "@/server/providers/tts/sarvam";
import { EVALUATION_SCHEMA, EVALUATION_SYSTEM, evaluationUserPrompt } from "@/server/prompts";

const PHRASE =
  "Tell me about yourself. My name is Priya and I recently completed my B Com degree. I enjoy helping customers solve their problems.";

describe.skipIf(!serverEnv.openai.apiKey)("OpenAI evaluation", () => {
  it(`returns schema-valid JSON from ${serverEnv.openai.model}`, async () => {
    const res = await new OpenAiProvider().completeJson({
      operation: "evaluation",
      system: EVALUATION_SYSTEM,
      user: evaluationUserPrompt({
        roleLabel: "Customer Support",
        experienceLabel: "Fresh graduate",
        question: "Tell me about yourself.",
        transcript:
          "Umm so my name is Priya and I am completed my B.Com from Mysore University. I am interested in customer support because I like talking with peoples.",
        durationSec: 25,
        wordsPerMinute: 70,
        language: "en-IN",
      }),
      schemaName: "answer_evaluation",
      schema: EVALUATION_SCHEMA as unknown as Record<string, unknown>,
      maxOutputTokens: serverEnv.openai.maxOutputTokensEvaluation,
      uid: null,
    });
    const data = res.data as { scores: Record<string, number>; improved_answer: string; mistakes: unknown[] };
    console.log(
      `[openai] model=${res.model} in=${res.inputTokens} out=${res.outputTokens} cost=$${res.costUsd.toFixed(5)} scores=${JSON.stringify(data.scores)}`,
    );
    expect(Object.keys(data.scores).sort()).toEqual(["clarity", "fluency", "grammar", "relevance", "structure"]);
    expect(data.improved_answer.length).toBeGreaterThan(40);
    expect(data.mistakes.length).toBeGreaterThan(0);
  });
});

/** Sarvam TTS as 16 kHz WAV (a format our STT path accepts), called directly for test audio. */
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
  expect(res.status, await res.clone().text().then((t) => t.slice(0, 300))).toBe(200);
  const json = (await res.json()) as { audios: string[] };
  return Buffer.from(json.audios[0], "base64");
}

describe.skipIf(!serverEnv.sarvam.apiKey)("Sarvam", () => {
  it(`TTS (${serverEnv.sarvam.ttsModel}, speaker ${serverEnv.sarvam.ttsSpeaker}) returns mp3 audio`, async () => {
    const out = await new SarvamTtsProvider().synthesize("Tell me about yourself.", { uid: null });
    console.log(`[sarvam-tts] ${out.audio.length} bytes ${out.mimeType}`);
    expect(out.audio.length).toBeGreaterThan(2000);
  });

  it(`STT (${serverEnv.sarvam.sttModel}) transcribes a >30s answer via silence-aware chunking`, async () => {
    const clip = parseWav(await ttsWav16k(PHRASE));
    // Repeat the clip with 0.6 s pauses until it is well past the 30 s REST limit.
    const pause = new Int16Array(Math.round(clip.sampleRate * 0.6));
    const parts: Int16Array[] = [];
    let total = 0;
    while (total < clip.sampleRate * 40) {
      parts.push(clip.samples, pause);
      total += clip.samples.length + pause.length;
    }
    const joined = new Int16Array(total);
    let o = 0;
    for (const p of parts) {
      joined.set(p, o);
      o += p.length;
    }
    const wav = encodeWav(joined, clip.sampleRate);

    const result = await new SarvamSttProvider().transcribeWav(wav, { uid: null });
    console.log(
      `[sarvam-stt] ${result.durationSec.toFixed(1)}s in ${result.chunks} chunks, lang=${result.language}: "${result.transcript.slice(0, 120)}…"`,
    );
    expect(result.durationSec).toBeGreaterThan(30);
    expect(result.chunks).toBeGreaterThanOrEqual(2);
    expect(result.transcript.toLowerCase()).toContain("customer");
  });
});
