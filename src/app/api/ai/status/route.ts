import { aiRoute } from "@/lib/ai/route";
import { aiConfigured } from "@/lib/ai/claude";

/** Whether AI/transcription keys are set, and this month's token usage with an estimated cost. */
export const GET = aiRoute(async ({ supabase }) => {
  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);
  const { data } = await supabase.from("ai_results").select("input_tokens, output_tokens").gte("created_at", monthStart.toISOString());
  const input = (data ?? []).reduce((s, r) => s + r.input_tokens, 0);
  const output = (data ?? []).reduce((s, r) => s + r.output_tokens, 0);
  return {
    configured: aiConfigured(),
    transcription: process.env.AI_MOCK === "1" || !!process.env.OPENAI_API_KEY,
    month: { input, output, calls: data?.length ?? 0, usd: Math.round(((input * 4 + output * 20) / 1_000_000) * 100) / 100 },
  };
});
