import "server-only";

/**
 * Central server configuration. Every model identifier, provider choice, limit
 * and price comes from the environment — nothing is chosen by the browser.
 */

function str(name: string, fallback = ""): string {
  const v = process.env[name];
  return v === undefined || v.trim() === "" ? fallback : v.trim();
}

function num(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

export const serverEnv = {
  providers: {
    llm: str("LLM_PROVIDER", "openai"),
    stt: str("STT_PROVIDER", "sarvam"),
    tts: str("TTS_PROVIDER", "sarvam"),
  },

  openai: {
    apiKey: str("OPENAI_API_KEY"),
    baseUrl: str("OPENAI_BASE_URL", "https://api.openai.com/v1"),
    model: str("OPENAI_MODEL", "gpt-6-luna"),
    /** gpt-6-luna supports: none | low | medium | high | xhigh | max. */
    reasoningEffort: str("OPENAI_REASONING_EFFORT", "low"),
    timeoutMs: num("OPENAI_TIMEOUT_MS", 45_000),
    maxOutputTokensEvaluation: num("OPENAI_MAX_OUTPUT_TOKENS_EVAL", 2000),
    maxOutputTokensQuestions: num("OPENAI_MAX_OUTPUT_TOKENS_QUESTIONS", 2500),
    /** USD per 1M tokens — gpt-6-luna list price at time of writing. */
    inputCostPer1M: num("OPENAI_INPUT_COST_PER_1M", 0.1),
    outputCostPer1M: num("OPENAI_OUTPUT_COST_PER_1M", 0.5),
  },

  sarvam: {
    apiKey: str("SARVAM_API_KEY"),
    baseUrl: str("SARVAM_BASE_URL", "https://api.sarvam.ai"),
    sttModel: str("SARVAM_STT_MODEL", "saaras:v4"),
    /** transcribe | translate | verbatim | translit | codemix. verbatim keeps fillers, which fluency feedback needs. */
    sttMode: str("SARVAM_STT_MODE", "verbatim"),
    /** "unknown" = auto-detect, preserving the language the user actually spoke. */
    sttLanguage: str("SARVAM_STT_LANGUAGE", "unknown"),
    ttsModel: str("SARVAM_TTS_MODEL", "bulbul:v4-flash"),
    ttsSpeaker: str("SARVAM_TTS_SPEAKER", "simran_en_customer"),
    ttsLanguage: str("SARVAM_TTS_LANGUAGE", "en-IN"),
    ttsPace: num("SARVAM_TTS_PACE", 0.95),
    timeoutMs: num("SARVAM_TIMEOUT_MS", 30_000),
    /** Estimated USD costs — verify against Sarvam's current pricing page. */
    sttCostPerHourUsd: num("SARVAM_STT_COST_USD_PER_HOUR", 0.36),
    ttsCostPer10kCharsUsd: num("SARVAM_TTS_COST_USD_PER_10K_CHARS", 0.24),
  },

  limits: {
    /** Length of a usage window in hours (Claude-style rolling reset). Plan limits live in src/config/plans.ts. */
    windowHours: Math.max(1, num("LIMIT_WINDOW_HOURS", 5)),
    requestsPerMinute: num("LIMIT_REQUESTS_PER_MINUTE", 30),
    /** Hard stop for all AI calls across all users for the current UTC day. 0 disables. */
    globalDailyBudgetUsd: num("GLOBAL_DAILY_BUDGET_USD", 5),
  },

  /** Dodo Payments (Merchant of Record). Checkout is enabled only when all of these are set. */
  dodo: {
    apiKey: str("DODO_PAYMENTS_API_KEY"),
    webhookSecret: str("DODO_PAYMENTS_WEBHOOK_SECRET"),
    /** "test_mode" (default) or "live_mode". */
    environment: str("DODO_PAYMENTS_ENVIRONMENT", "test_mode") === "live_mode" ? ("live_mode" as const) : ("test_mode" as const),
    /** One-time product created in the Dodo dashboard for Interview Sprint (₹99). */
    sprintProductId: str("DODO_SPRINT_PRODUCT_ID"),
    timeoutMs: num("DODO_TIMEOUT_MS", 15_000),
  },

  questionBank: {
    /** Pool refresh age in days. A pool is generated once per role/type and reused by all users. */
    maxAgeDays: num("QUESTION_BANK_MAX_AGE_DAYS", 30),
  },
} as const;

export function missingServerConfig(): string[] {
  const missing: string[] = [];
  if (!serverEnv.openai.apiKey) missing.push("OPENAI_API_KEY");
  if (!serverEnv.sarvam.apiKey) missing.push("SARVAM_API_KEY");
  if (!process.env.FIREBASE_PROJECT_ID && !process.env.FIREBASE_SERVICE_ACCOUNT && !process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    missing.push("FIREBASE_PROJECT_ID / FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY");
  }
  return missing;
}
