import "server-only";
import { serverEnv } from "../../env";
import { ProviderError, fetchWithTimeout, parseRetryAfter, withRetry } from "../../retry";
import { recordUsage } from "../../usage";
import type { JsonCompletionRequest, JsonCompletionResult, LlmProvider } from "./types";

const PROVIDER = "openai";

interface ResponsesApiOutput {
  status?: string;
  incomplete_details?: { reason?: string } | null;
  output?: Array<{
    type: string;
    content?: Array<{ type: string; text?: string; refusal?: string }>;
  }>;
  usage?: { input_tokens?: number; output_tokens?: number };
  error?: { message?: string } | null;
}

function mapHttpError(status: number, body: string, retryAfter: string | null): ProviderError {
  let code = "";
  try {
    const parsed = JSON.parse(body) as { error?: { code?: string; type?: string } };
    code = parsed.error?.code ?? parsed.error?.type ?? "";
  } catch {
    /* non-JSON body */
  }
  const detail = `HTTP ${status} ${code}`.trim();
  if (status === 429 && code === "insufficient_quota") return new ProviderError(PROVIDER, "no_credits", detail);
  if (status === 429) return new ProviderError(PROVIDER, "rate_limited", detail, parseRetryAfter(retryAfter));
  if (status === 401 || status === 403) return new ProviderError(PROVIDER, "auth", detail);
  if (status === 400 || status === 404 || status === 422) return new ProviderError(PROVIDER, "bad_input", detail);
  return new ProviderError(PROVIDER, "overloaded", detail, parseRetryAfter(retryAfter));
}

function extractText(json: ResponsesApiOutput): string {
  for (const item of json.output ?? []) {
    if (item.type !== "message") continue;
    for (const part of item.content ?? []) {
      if (part.type === "refusal") throw new ProviderError(PROVIDER, "bad_output", "model refused");
      if (part.type === "output_text" && typeof part.text === "string") return part.text;
    }
  }
  throw new ProviderError(PROVIDER, "bad_output", "no output_text in response");
}

/** OpenAI Responses API with strict JSON-schema structured output. */
export class OpenAiProvider implements LlmProvider {
  readonly name = PROVIDER;
  get model() {
    return serverEnv.openai.model;
  }

  isConfigured() {
    return Boolean(serverEnv.openai.apiKey && serverEnv.openai.model);
  }

  async completeJson(req: JsonCompletionRequest): Promise<JsonCompletionResult> {
    const cfg = serverEnv.openai;
    if (!this.isConfigured()) throw new ProviderError(PROVIDER, "not_configured", "OPENAI_API_KEY/OPENAI_MODEL missing");

    const body: Record<string, unknown> = {
      model: cfg.model,
      input: [
        { role: "system", content: req.system },
        { role: "user", content: req.user },
      ],
      text: {
        format: { type: "json_schema", name: req.schemaName, schema: req.schema, strict: true },
      },
      max_output_tokens: req.maxOutputTokens,
      // Don't keep prompts/answers on OpenAI's side beyond what the API requires.
      store: false,
    };
    const effort = req.reasoningEffort ?? cfg.reasoningEffort;
    if (effort) body.reasoning = { effort };

    const started = Date.now();
    try {
      const json = await withRetry(
        async () => {
          const res = await fetchWithTimeout(
            PROVIDER,
            `${cfg.baseUrl}/responses`,
            {
              method: "POST",
              headers: { Authorization: `Bearer ${cfg.apiKey}`, "Content-Type": "application/json" },
              body: JSON.stringify(body),
            },
            cfg.timeoutMs,
          );
          const text = await res.text();
          if (!res.ok) throw mapHttpError(res.status, text, res.headers.get("retry-after"));
          return JSON.parse(text) as ResponsesApiOutput;
        },
        { retries: 2, label: `openai/${req.operation}` },
      );

      if (json.status === "incomplete") {
        throw new ProviderError(PROVIDER, "bad_output", `incomplete: ${json.incomplete_details?.reason ?? "unknown"}`);
      }

      const inputTokens = json.usage?.input_tokens ?? 0;
      const outputTokens = json.usage?.output_tokens ?? 0;
      const costUsd = (inputTokens * cfg.inputCostPer1M + outputTokens * cfg.outputCostPer1M) / 1_000_000;

      let data: unknown;
      try {
        data = JSON.parse(extractText(json));
      } catch (err) {
        if (err instanceof ProviderError) throw err;
        throw new ProviderError(PROVIDER, "bad_output", "output was not valid JSON");
      }

      recordUsage({
        uid: req.uid,
        provider: PROVIDER,
        operation: req.operation,
        model: cfg.model,
        units: { inputTokens, outputTokens },
        costUsd,
        ok: true,
        latencyMs: Date.now() - started,
      });
      return { data, model: cfg.model, inputTokens, outputTokens, costUsd };
    } catch (err) {
      recordUsage({
        uid: req.uid,
        provider: PROVIDER,
        operation: req.operation,
        model: cfg.model,
        units: {},
        costUsd: 0,
        ok: false,
        latencyMs: Date.now() - started,
      });
      throw err;
    }
  }
}
