import "server-only";

export interface SpeechResult {
  audio: Buffer;
  mimeType: string;
  extension: string;
}

/** Text-to-speech provider. Voice/language come from server configuration. */
export interface TtsProvider {
  readonly name: string;
  readonly model: string;
  /** Identifies voice settings; part of the cache key so a voice change invalidates cached audio. */
  readonly voiceKey: string;
  isConfigured(): boolean;
  synthesize(text: string, opts: { uid: string | null }): Promise<SpeechResult>;
}
