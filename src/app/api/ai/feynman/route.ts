import { aiRoute, notesContext, UserError } from "@/lib/ai/route";
import { cached, cacheKey } from "@/lib/ai/cache";
import { MATH_STYLE, structured } from "@/lib/ai/claude";
import { FeynmanSchema } from "@/lib/ai/schemas";

export const maxDuration = 300;

/** Explain-it-back: mark an explanation for gaps and misconceptions against the chapter's notes. */
export const POST = aiRoute(async ({ supabase, req }) => {
  const { chapterId, concept, explanation } = (await req.json()) as { chapterId: string; concept: string; explanation: string };
  if (!concept?.trim() || (explanation?.trim().length ?? 0) < 20) throw new UserError("Name the concept and write at least a couple of sentences.");
  const notes = await notesContext(supabase, { chapterId }, 200_000);
  const { data } = await cached(supabase, "feynman", cacheKey(chapterId, concept, explanation), () =>
    structured({
      schema: FeynmanSchema,
      system: `You check a student's plain-language explanation of a concept from "${notes.title}" (Feynman technique). Judge correctness and completeness against the course notes when they cover it, otherwise against standard university material. Be specific and kind; quote the student's words when pointing out a misconception. ${MATH_STYLE}`,
      content: [
        ...(notes.text ? [{ type: "text" as const, text: `<course_notes>\n${notes.text}\n</course_notes>`, cache_control: { type: "ephemeral" as const } }] : []),
        { type: "text", text: `<concept>${concept}</concept>\n<student_explanation>\n${explanation}\n</student_explanation>` },
      ],
      effort: "medium",
      mock: () => ({ score: 70, verdict: "Mostly right but misses the role of variance.", gaps: ["Doesn't mention variance $np(1-p)$"], misconceptions: [], improved_explanation: "A binomial counts successes in $n$ independent trials." }),
    }),
  );
  return data;
});
