import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";

export const MODEL = "claude-opus-5-5";
// On a safety-classifier refusal the API re-runs the request on a fallback model it picks.
const FALLBACK_BETA = "server-side-fallback-2026-07-01";

export class AiNotConfiguredError extends Error {
  constructor() {
    super("AI is not set up: add ANTHROPIC_API_KEY to the app's environment variables (Vercel → Settings → Environment Variables).");
  }
}
export class AiRefusedError extends Error {}

export const aiMock = () => process.env.AI_MOCK === "1";
export const aiConfigured = () => aiMock() || !!process.env.ANTHROPIC_API_KEY;

let client: Anthropic | undefined;
export function anthropic(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) throw new AiNotConfiguredError();
  client ??= new Anthropic();
  return client;
}

export type Usage = { input_tokens: number; output_tokens: number };
export type ContentBlock = Anthropic.Beta.BetaContentBlockParam;

/**
 * One structured-output call: the reply is validated against `schema`.
 * Streams under the hood so long generations don't hit HTTP timeouts.
 */
export async function structured<S extends z.ZodType>(opts: {
  schema: S;
  system: string;
  content: ContentBlock[];
  effort?: "low" | "medium" | "high";
  maxTokens?: number;
  mock: () => z.infer<S>;
}): Promise<{ data: z.infer<S>; usage: Usage }> {
  if (aiMock()) return { data: opts.mock(), usage: { input_tokens: 0, output_tokens: 0 } };
  const stream = anthropic().beta.messages.stream({
    model: MODEL,
    max_tokens: opts.maxTokens ?? 32000,
    betas: [FALLBACK_BETA],
    fallbacks: "default",
    system: opts.system,
    output_config: { effort: opts.effort ?? "medium", format: betaZodOutputFormat(opts.schema) },
    messages: [{ role: "user", content: opts.content }],
  });
  const message = await stream.finalMessage();
  if (message.stop_reason === "refusal") {
    throw new AiRefusedError(message.stop_details?.explanation ?? "The AI declined this request.");
  }
  if (message.stop_reason === "max_tokens" || message.parsed_output == null) {
    throw new Error("The AI reply was cut off or malformed. Try a smaller file or fewer items.");
  }
  return {
    data: message.parsed_output as z.infer<S>,
    usage: { input_tokens: message.usage.input_tokens, output_tokens: message.usage.output_tokens },
  };
}

/** Streaming plain-text reply (chat). Yields text chunks; resolves usage at the end. */
export async function* streamText(opts: {
  system: Anthropic.Beta.BetaTextBlockParam[];
  messages: Anthropic.Beta.BetaMessageParam[];
  effort?: "low" | "medium" | "high";
  onDone?: (usage: Usage) => void;
  mock: () => string;
}): AsyncGenerator<string> {
  if (aiMock()) {
    for (const word of opts.mock().split(/(?<= )/)) yield word;
    opts.onDone?.({ input_tokens: 0, output_tokens: 0 });
    return;
  }
  const stream = anthropic().beta.messages.stream({
    model: MODEL,
    max_tokens: 16000,
    betas: [FALLBACK_BETA],
    fallbacks: "default",
    system: opts.system,
    output_config: { effort: opts.effort ?? "low" },
    messages: opts.messages,
  });
  for await (const event of stream) {
    if (event.type === "content_block_delta" && event.delta.type === "text_delta") yield event.delta.text;
  }
  const final = await stream.finalMessage();
  if (final.stop_reason === "refusal") yield "\n\n(The AI declined to answer this.)";
  opts.onDone?.({ input_tokens: final.usage.input_tokens, output_tokens: final.usage.output_tokens });
}

/** Content blocks for a stored file, by type. PDFs and images go to Claude as-is. */
export function fileBlocks(file: { mime: string; name: string; bytes: Buffer }): ContentBlock[] | null {
  const data = file.bytes.toString("base64");
  if (file.mime === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
    return [{ type: "document", source: { type: "base64", media_type: "application/pdf", data }, title: file.name }];
  }
  const img = ["image/jpeg", "image/png", "image/gif", "image/webp"].find((t) => t === file.mime);
  if (img) {
    return [{ type: "image", source: { type: "base64", media_type: img as "image/jpeg" | "image/png" | "image/gif" | "image/webp", data } }];
  }
  return null;
}

export const MATH_STYLE =
  "Write maths in LaTeX: $...$ inline and $$...$$ for display equations. Use \\$ for a literal dollar sign (currency). Keep notation exam-standard.";
