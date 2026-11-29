import { aiRoute, UserError } from "@/lib/ai/route";
import { cached, cacheKey } from "@/lib/ai/cache";
import { MATH_STYLE, structured } from "@/lib/ai/claude";
import { HintSchema } from "@/lib/ai/schemas";

export const maxDuration = 120;

const LEVELS = {
  1: "Give a NUDGE: one short sentence pointing at the idea or formula to use. Do not do any of the working.",
  2: "Give the NEXT STEP only: based on the student's working so far, show exactly the next step and stop. Do not finish the question.",
} as const;

/** "I'm stuck" hints. Level 3 (full solution) is shown from the question bank, without AI. */
export const POST = aiRoute(async ({ supabase, req }) => {
  const { questionId, level, work } = (await req.json()) as { questionId: string; level: 1 | 2; work?: string };
  if (level !== 1 && level !== 2) throw new UserError("Level must be 1 or 2");
  const { data: q } = await supabase.from("questions").select("question, solution, chapters(title, units(name))").eq("id", questionId).maybeSingle();
  if (!q) throw new UserError("Question not found");
  const { data } = await cached(supabase, "hint", cacheKey(questionId, level, work?.trim() ?? ""), () =>
    structured({
      schema: HintSchema,
      system: `You are a patient tutor for ${q.chapters?.units?.name ?? "a university course"} (${q.chapters?.title ?? ""}). ${LEVELS[level]} ${MATH_STYLE}`,
      content: [
        {
          type: "text",
          text: `<question>\n${q.question}\n</question>\n${q.solution ? `<reference_solution>\n${q.solution}\n</reference_solution>\n` : ""}<student_working>\n${work?.trim() || "(nothing yet)"}\n</student_working>`,
        },
      ],
      effort: "low",
      maxTokens: 4000,
      mock: () => ({ hint: level === 1 ? "Think about which distribution counts successes in $n$ trials." : "Next: write $P(X=2)=\\binom{n}{2}p^2(1-p)^{n-2}$." }),
    }),
  );
  return data;
});
