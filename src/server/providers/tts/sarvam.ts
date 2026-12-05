import "server-only";
import { serverEnv } from "../../env";
import { ProviderError, fetchWithTimeout, withRetry } from "../../retry";
import { recordUsage } from "../../usage";
import { mapSarvamError } from "../sarvam/errors";
import type { SpeechResult, TtsProvider } from "./types";

const PROVIDER = "sarvam-tts";
/** Documented per-request limit is 2,500 characters. */
const MAX_CHARS = 2400;

/** Sarvam Bulbul text-to-speech (POST /text-to-speech, JSON → base64 audio). */
export class SarvamTtsProvider implements TtsProvider {
  readonly name = PROVIDER;
  get model() {
    return serverEnv.sarvam.ttsModel;
  }
  get voiceKey() {
    const c = serverEnv.sarvam;
    return `${c.ttsModel}|${c.ttsSpeaker}|${c.ttsLanguage}|${c.ttsPace}`;
  }

  isConfigured() {
    return Boolean(serverEnv.sarvam.apiKey);
  }

  async synthesize(rawText: string, opts: { uid: string | null }): Promise<SpeechResult> {
    const cfg = serverEnv.sarvam;
    if (!this.isConfigured()) throw new ProviderError(PROVIDER, "not_configured", "SARVAM_API_KEY missing");
    const text = rawText.trim().slice(0, MAX_CHARS);
    if (!text) throw new ProviderError(PROVIDER, "bad_input", "empty text");

    const started = Date.now();
    try {
      const json = await withRetry(
        async () => {
          const res = await fetchWithTimeout(
            PROVIDER,
            `${cfg.baseUrl}/text-to-speech`,
            {
              method: "POST",
              headers: { "api-subscription-key": cfg.apiKey, "Content-Type": "application/json" },
              body: JSON.stringify({
                text,
                language_code: cfg.ttsLanguage,
                model: cfg.ttsModel,
                speaker: cfg.ttsSpeaker,
                pace: cfg.ttsPace,
                speech_sample_rate: 24000,
                output_audio_codec: "mp3",
              }),
            },
            cfg.timeoutMs,
          );
          const body = await res.text();
          if (!res.ok) throw mapSarvamError(PROVIDER, res.status, body, res.headers.get("retry-after"));
          return JSON.parse(body) as { audios?: string[] };
        },
        { retries: 3, label: PROVIDER },
      );

      const b64 = json.audios?.[0];
      if (!b64) throw new ProviderError(PROVIDER, "bad_output", "no audio returned");
      const audio = Buffer.from(b64, "base64");

      recordUsage({
        uid: opts.uid,
        provider: PROVIDER,
        operation: "tts",
        model: cfg.ttsModel,
        units: { characters: text.length },
        costUsd: (text.length / 10_000) * cfg.ttsCostPer10kCharsUsd,
        ok: true,
        latencyMs: Date.now() - started,
      });
      return { audio, mimeType: "audio/mpeg", extension: "mp3" };
    } catch (err) {
      recordUsage({
        uid: opts.uid,
        provider: PROVIDER,
        operation: "tts",
        model: cfg.ttsModel,
        units: { characters: text.length },
        costUsd: 0,
        ok: false,
        latencyMs: Date.now() - started,
      });
      throw err;
    }
  }
}
