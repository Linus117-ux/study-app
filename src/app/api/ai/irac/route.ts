import { aiRoute, UserError } from "@/lib/ai/route";
import { cached, cacheKey } from "@/lib/ai/cache";
import { structured } from "@/lib/ai/claude";
import { IracSchema } from "@/lib/ai/schemas";

export const maxDuration = 300;

/** Mark an IRAC answer. Uses the student's own case briefs as the preferred authorities. */
export const POST = aiRoute(async ({ supabase, req }) => {
  const { answerId } = (await req.json()) as { answerId: string };
  const { data: a } = await supabase.from("irac_answers").select("*, units(name)").eq("id", answerId).maybeSingle();
  if (!a) throw new UserError("Answer not found");
  const { data: briefs } = await supabase.from("case_briefs").select("name, rule, holding").eq("unit_id", a.unit_id);
  const { data } = await cached(supabase, "irac", cacheKey(a.id, a.issue, a.rule, a.application, a.conclusion), () =>
    structured({
      schema: IracSchema,
      system:
        "You mark university Business Law problem answers written in IRAC form (Issue, Rule, Application, Conclusion), for a Kenyan Bachelor of Business Science student (common-law contract, agency, company and commercial law). Be specific, cite the student's words, and prefer the authorities in their case briefs when relevant. Don't invent case citations; if unsure of a citation, name the principle instead.",
      content: [
        ...(briefs?.length
          ? [{ type: "text" as const, text: `<my_case_briefs>\n${briefs.map((b) => `${b.name}: ${b.rule} — ${b.holding}`).join("\n")}\n</my_case_briefs>` }]
          : []),
        {
          type: "text",
          text: `<question>\n${a.prompt}\n</question>\n<issue>\n${a.issue}\n</issue>\n<rule>\n${a.rule}\n</rule>\n<application>\n${a.application}\n</application>\n<conclusion>\n${a.conclusion}\n</conclusion>`,
        },
      ],
      effort: "medium",
      mock: () => ({ score: 62, issue: "Issue identified (offer vs invitation to treat).", rule: "Cite Carlill and Partridge v Crittenden.", application: "Apply each element to the advert.", conclusion: "Clear.", authorities_to_cite: ["Carlill v Carbolic Smoke Ball Co [1893]"], model_outline: "I: Was the advert an offer? R: …" }),
    }),
  );
  await supabase.from("irac_answers").update({ feedback: data }).eq("id", a.id);
  return data;
});
