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
  logTag: string;
}): Promise<Record<string, unknown>> {
  const message = await anthropic.beta.messages
    .stream({
      model: opts.model,
      max_tokens: opts.maxTokens,
      system: opts.system,
      messages: [{ role: "user", content: opts.content }],
      ...(opts.effort ? { output_config: { effort: opts.effort } } : {}),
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

  // Strip any accidental markdown fences / preamble around the JSON object
  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    console.error(`[${opts.logTag}] No JSON in response:`, rawText.slice(0, 1000));
    throw new Error("Claude did not return valid JSON");
  }
  return JSON.parse(jsonMatch[0]);
}
