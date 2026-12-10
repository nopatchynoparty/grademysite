import Anthropic from "@anthropic-ai/sdk";

export const anthropic = new Anthropic();

// Free 5-rule scan
export const SCAN_MODEL = "claude-sonnet-5-5";
// Paid 22-rule analysis
export const ANALYSIS_MODEL = "claude-opus-5-5";

// If a model's safety classifier declines (false positives happen), retry on the previous
// generation inside the same request so a scan never dead-ends with an empty response.
const FALLBACK: Record<string, string> = {
  [SCAN_MODEL]: "claude-sonnet-5",
  [ANALYSIS_MODEL]: "claude-opus-5",
};

type UserContent = Anthropic.Beta.BetaMessageParam["content"];

/**
 * Runs a single-turn request and returns the parsed JSON object from the reply.
 * Streams so a large max_tokens (thinking + long JSON) never hits the HTTP timeout.
 */
export async function runJsonPrompt(opts: {
  model: string;
  system: string;
  content: UserContent;
  maxTokens: number;
  effort?: "low" | "medium" | "high" | "xhigh" | "max";
  /** JSON schema the API enforces on the reply (structured outputs) */
  schema?: Record<string, unknown>;
  logTag: string;
}): Promise<Record<string, unknown>> {
  const message = await anthropic.beta.messages
    .stream({
      model: opts.model,
      max_tokens: opts.maxTokens,
      system: opts.system,
      messages: [{ role: "user", content: opts.content }],
      output_config: {
        ...(opts.effort ? { effort: opts.effort } : {}),
        ...(opts.schema ? { format: { type: "json_schema" as const, schema: opts.schema } } : {}),
      },
      betas: ["server-side-fallback-2026-06-01"],
      fallbacks: [{ model: FALLBACK[opts.model] }],
    })
    .finalMessage();

  console.log(
    `[${opts.logTag}] model=${message.model} stop=${message.stop_reason} out_tokens=${message.usage.output_tokens}`
  );

  if (message.stop_reason === "refusal") {
    throw new Error(`[${opts.logTag}] Model declined: ${message.stop_details?.category ?? "unknown"}`);
  }
  if (message.stop_reason === "max_tokens") {
    throw new Error(`[${opts.logTag}] Response truncated at max_tokens (${opts.maxTokens})`);
  }

  const rawText = message.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");

  const json = extractFirstJsonObject(rawText);
  if (!json) {
    console.error(`[${opts.logTag}] No JSON in response:`, rawText.slice(0, 1000));
    throw new Error("Claude did not return valid JSON");
  }
  return JSON.parse(json);
}

/**
 * Returns the first complete top-level {...} in the text, ignoring any preamble, markdown
 * fences, or trailing commentary. Braces inside JSON strings are skipped.
 */
export function extractFirstJsonObject(text: string): string | null {
  const start = text.indexOf("{");
  if (start === -1) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{") depth++;
    else if (ch === "}" && --depth === 0) return text.slice(start, i + 1);
  }
  return null;
}
