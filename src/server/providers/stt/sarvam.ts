import "server-only";
import { serverEnv } from "../../env";
import { ProviderError, fetchWithTimeout, withRetry } from "../../retry";
import { recordUsage } from "../../usage";
import { encodeWav, parseWav, splitOnSilence } from "../../audio/wav";
import { mapSarvamError } from "../sarvam/errors";
import type { SttProvider, TranscriptionResult } from "./types";

const PROVIDER = "sarvam-stt";
/** Sarvam's REST endpoint accepts up to 30 s; keep a safety margin. */
const MAX_CHUNK_SEC = 25;
const CONCURRENCY = 2;

interface SarvamSttResponse {
  request_id?: string | null;
  transcript?: string;
  language_code?: string | null;
}

/**
 * Sarvam Saaras speech-to-text (POST /speech-to-text, multipart).
 * Recordings longer than the REST limit are split at quiet points into
 * contiguous chunks — nothing is truncated — and transcripts are joined in order.
 */
export class SarvamSttProvider implements SttProvider {
  readonly name = PROVIDER;
  get model() {
    return serverEnv.sarvam.sttModel;
  }

  isConfigured() {
    return Boolean(serverEnv.sarvam.apiKey);
  }

  private async transcribeChunk(wav: Buffer): Promise<SarvamSttResponse> {
    const cfg = serverEnv.sarvam;
    return withRetry(
      async () => {
        const form = new FormData();
        form.append("file", new Blob([new Uint8Array(wav)], { type: "audio/wav" }), "answer.wav");
        form.append("model", cfg.sttModel);
        form.append("mode", cfg.sttMode);
        form.append("language_code", cfg.sttLanguage);
        const res = await fetchWithTimeout(
          PROVIDER,
          `${cfg.baseUrl}/speech-to-text`,
          { method: "POST", headers: { "api-subscription-key": cfg.apiKey }, body: form },
          cfg.timeoutMs,
        );
        const text = await res.text();
        if (!res.ok) throw mapSarvamError(PROVIDER, res.status, text, res.headers.get("retry-after"));
        try {
          return JSON.parse(text) as SarvamSttResponse;
        } catch {
          throw new ProviderError(PROVIDER, "bad_output", "non-JSON response");
        }
      },
      { retries: 3, label: PROVIDER },
    );
  }

  async transcribeWav(wav: Buffer, opts: { uid: string | null }): Promise<TranscriptionResult> {
    if (!this.isConfigured()) throw new ProviderError(PROVIDER, "not_configured", "SARVAM_API_KEY missing");
    const audio = parseWav(wav);
    const chunks = splitOnSilence(audio, MAX_CHUNK_SEC);
    const results: SarvamSttResponse[] = new Array(chunks.length);
    const started = Date.now();

    try {
      for (let i = 0; i < chunks.length; i += CONCURRENCY) {
        const batch = chunks.slice(i, i + CONCURRENCY);
        const out = await Promise.all(batch.map((c) => this.transcribeChunk(encodeWav(c, audio.sampleRate))));
        out.forEach((r, j) => (results[i + j] = r));
      }
    } catch (err) {
      recordUsage({
        uid: opts.uid,
        provider: PROVIDER,
        operation: "transcription",
        model: this.model,
        units: { seconds: Math.round(audio.durationSec), chunks: chunks.length },
        costUsd: 0,
        ok: false,
        latencyMs: Date.now() - started,
      });
      throw err;
    }

    const transcript = results
      .map((r) => (r.transcript ?? "").trim())
      .filter(Boolean)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    const language = results.find((r) => r.language_code)?.language_code ?? null;

    recordUsage({
      uid: opts.uid,
      provider: PROVIDER,
      operation: "transcription",
      model: this.model,
      units: { seconds: Math.round(audio.durationSec), chunks: chunks.length },
      costUsd: (audio.durationSec / 3600) * serverEnv.sarvam.sttCostPerHourUsd,
      ok: true,
      latencyMs: Date.now() - started,
    });

    return { transcript, language, durationSec: audio.durationSec, chunks: chunks.length };
  }
}
