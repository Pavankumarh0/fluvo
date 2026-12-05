import "server-only";
import { serverEnv } from "../env";
import { OpenAiProvider } from "./llm/openai";
import type { LlmProvider } from "./llm/types";
import { SarvamSttProvider } from "./stt/sarvam";
import type { SttProvider } from "./stt/types";
import { SarvamTtsProvider } from "./tts/sarvam";
import type { TtsProvider } from "./tts/types";

/**
 * Provider registry. The interview workflow depends only on the interfaces;
 * to swap a provider, add an implementation and register it here, then set
 * LLM_PROVIDER / STT_PROVIDER / TTS_PROVIDER.
 */
const llmProviders: Record<string, () => LlmProvider> = { openai: () => new OpenAiProvider() };
const sttProviders: Record<string, () => SttProvider> = { sarvam: () => new SarvamSttProvider() };
const ttsProviders: Record<string, () => TtsProvider> = { sarvam: () => new SarvamTtsProvider() };

function pick<T>(registry: Record<string, () => T>, key: string, kind: string): T {
  const factory = registry[key];
  if (!factory) throw new Error(`Unknown ${kind} provider "${key}". Known: ${Object.keys(registry).join(", ")}`);
  return factory();
}

export const llm = (): LlmProvider => pick(llmProviders, serverEnv.providers.llm, "LLM");
export const stt = (): SttProvider => pick(sttProviders, serverEnv.providers.stt, "STT");
export const tts = (): TtsProvider => pick(ttsProviders, serverEnv.providers.tts, "TTS");
