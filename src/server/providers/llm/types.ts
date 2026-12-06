import "server-only";

export interface JsonCompletionRequest {
  /** Logical operation name, used for usage logging. */
  operation: "questions" | "evaluation" | "conversation";
  /** Overrides the default reasoning effort (e.g. "none" for fast conversational turns). */
  reasoningEffort?: string;
  system: string;
  user: string;
  schemaName: string;
  /** JSON Schema (strict-compatible: every property required, no additionalProperties). */
  schema: Record<string, unknown>;
  maxOutputTokens: number;
  uid: string | null;
}

export interface JsonCompletionResult {
  data: unknown;
  model: string;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
}

/** Any text-intelligence provider must offer structured JSON completion. */
export interface LlmProvider {
  readonly name: string;
  readonly model: string;
  isConfigured(): boolean;
  completeJson(req: JsonCompletionRequest): Promise<JsonCompletionResult>;
}
