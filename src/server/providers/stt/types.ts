import "server-only";

export interface TranscriptionResult {
  transcript: string;
  /** BCP-47 code detected by the provider, e.g. "en-IN". */
  language: string | null;
  durationSec: number;
  chunks: number;
}

/** Speech-to-text provider. Input is always 16 kHz mono PCM16 WAV. */
export interface SttProvider {
  readonly name: string;
  readonly model: string;
  isConfigured(): boolean;
  transcribeWav(wav: Buffer, opts: { uid: string | null }): Promise<TranscriptionResult>;
}
