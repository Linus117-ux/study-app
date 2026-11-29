import "server-only";
import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/lib/database.types";
import { MODEL, type Usage } from "./claude";

type DB = SupabaseClient<Database>;

export const cacheKey = (...parts: unknown[]) => createHash("sha256").update(JSON.stringify(parts)).digest("hex");

/** Return a cached AI result, or run `fn`, store its output and token usage, and return it. */
export async function cached<T>(
  supabase: DB,
  kind: string,
  key: string,
  fn: () => Promise<{ data: T; usage: Usage }>,
  opts: { refresh?: boolean } = {},
): Promise<{ data: T; cached: boolean }> {
  if (!opts.refresh) {
    const { data: hit } = await supabase.from("ai_results").select("output").eq("kind", kind).eq("cache_key", key).maybeSingle();
    if (hit) return { data: hit.output as T, cached: true };
  }
  const { data, usage } = await fn();
  await supabase.from("ai_results").upsert(
    { kind, cache_key: key, output: data as NonNullable<Json>, model: MODEL, input_tokens: usage.input_tokens, output_tokens: usage.output_tokens },
    { onConflict: "user_id,kind,cache_key" },
  );
  return { data, cached: false };
}

export async function logUsage(supabase: DB, kind: string, usage: Usage) {
  await supabase.from("ai_results").insert({
    kind,
    cache_key: cacheKey(kind, Date.now(), Math.random()),
    output: {},
    model: MODEL,
    input_tokens: usage.input_tokens,
    output_tokens: usage.output_tokens,
  });
}
