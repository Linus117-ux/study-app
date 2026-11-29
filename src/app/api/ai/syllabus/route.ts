import { aiRoute, loadFile, UserError } from "@/lib/ai/route";
import { cached, cacheKey } from "@/lib/ai/cache";
import { fileBlocks, structured, type ContentBlock } from "@/lib/ai/claude";
import { SyllabusSchema } from "@/lib/ai/schemas";

export const maxDuration = 300;

/** Course outline (pasted or a stored file) → proposed chapters and topics. */
export const POST = aiRoute(async ({ supabase, req }) => {
  const { unitId, text, fileId } = (await req.json()) as { unitId: string; text?: string; fileId?: string };
  const { data: unit } = await supabase.from("units").select("name").eq("id", unitId).maybeSingle();
  if (!unit) throw new UserError("Unit not found");
  let content: ContentBlock[];
  let src: unknown;
  if (fileId) {
    const { file, bytes } = await loadFile(supabase, fileId);
    const blocks = bytes ? fileBlocks({ mime: file.mime_type ?? "", name: file.name, bytes }) : null;
    if (blocks) content = blocks;
    else if (file.extracted_text) content = [{ type: "text", text: file.extracted_text }];
    else throw new UserError("Use a PDF or photo of the outline, or paste it as text.");
    src = [file.id, file.size_bytes];
  } else if (text?.trim()) {
    content = [{ type: "text", text: `<outline>\n${text}\n</outline>` }];
    src = text;
  } else throw new UserError("Paste the course outline or choose a file.");

  const { data } = await cached(supabase, "syllabus", cacheKey(unitId, src), () =>
    structured({
      schema: SyllabusSchema,
      system: `You split a university course outline for "${unit.name}" into revision chapters (usually 6-14, in teaching order), each with its topics. Use the outline's own headings and wording. Leave out admin content (assessment weights, reading lists, office hours).`,
      content: [...content, { type: "text", text: "Propose the chapters and topics." }],
      effort: "low",
      mock: () => ({ chapters: [{ title: "Introduction to probability", topics: ["Sample spaces", "Axioms"] }, { title: "Random variables", topics: ["PMF", "CDF"] }] }),
    }),
  );
  return data;
});
