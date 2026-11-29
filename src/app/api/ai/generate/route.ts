import { aiRoute, loadFile, UserError } from "@/lib/ai/route";
import { cached, cacheKey } from "@/lib/ai/cache";
import { fileBlocks, MATH_STYLE, structured, type ContentBlock } from "@/lib/ai/claude";
import { GeneratedSchema, type Generated } from "@/lib/ai/schemas";

export const maxDuration = 300;

/** Propose flashcards and exam-style questions from a file or pasted notes. Nothing is saved until you confirm. */
export const POST = aiRoute(async ({ supabase, req }) => {
  const body = (await req.json()) as { chapterId: string; fileId?: string; text?: string; cards?: number; questions?: number; refresh?: boolean };
  const nCards = Math.min(60, Math.max(0, body.cards ?? 15));
  const nQuestions = Math.min(30, Math.max(0, body.questions ?? 5));

  const { data: chapter } = await supabase.from("chapters").select("title, units(name)").eq("id", body.chapterId).maybeSingle();
  if (!chapter) throw new UserError("Chapter not found");

  let content: ContentBlock[];
  let sourceKey: unknown;
  if (body.fileId) {
    const { file, bytes } = await loadFile(supabase, body.fileId);
    const direct = bytes && bytes.length < 30 * 1024 * 1024 ? fileBlocks({ mime: file.mime_type ?? "", name: file.name, bytes }) : null;
    if (direct) content = direct;
    else if (file.extracted_text) content = [{ type: "text", text: `<document name="${file.name}">\n${file.extracted_text}\n</document>` }];
    else throw new UserError("Read the file's text first (Extract text), then generate.");
    sourceKey = [file.id, file.size_bytes, file.extracted_text?.length ?? 0];
  } else if (body.text?.trim()) {
    content = [{ type: "text", text: `<notes>\n${body.text}\n</notes>` }];
    sourceKey = body.text;
  } else {
    throw new UserError("Choose a file or paste some notes.");
  }

  const unit = chapter.units?.name ?? "";
  const key = cacheKey(body.chapterId, sourceKey, nCards, nQuestions);
  const { data, cached: wasCached } = await cached<Generated>(
    supabase,
    "generate",
    key,
    () =>
      structured({
        schema: GeneratedSchema,
        system: [
          `You write revision material for a Bachelor of Business Science (Financial Engineering) student, unit "${unit}", chapter "${chapter.title}".`,
          "Use only the material provided; don't invent facts beyond it. Prefer active recall: one idea per flashcard, specific questions, short precise answers.",
          "Exam questions should look like real university exam questions for this unit, with a complete step-by-step worked solution and realistic marks.",
          "For calculation topics (probability, calculus, differential equations, finance), include numerical questions with worked steps.",
          MATH_STYLE,
        ].join(" "),
        content: [
          ...content,
          { type: "text", text: `Write ${nCards} flashcards and ${nQuestions} exam-style questions from this material for the chapter "${chapter.title}".` },
        ],
        effort: "medium",
        mock: () => ({
          cards: Array.from({ length: Math.min(nCards, 3) }, (_, i) => ({ front: `Mock card ${i + 1}: what is $E[X]$ for Bin(n,p)?`, back: "$np$" })),
          questions: Array.from({ length: Math.min(nQuestions, 2) }, (_, i) => ({ question: `Mock question ${i + 1}: find $P(X=2)$ for Poisson($\\lambda=3$).`, solution: "$$P(X=2)=\\frac{e^{-3}3^2}{2!}=0.224$$", marks: 4 })),
        }),
      }),
    { refresh: body.refresh },
  );
  return { ...data, cached: wasCached };
});
