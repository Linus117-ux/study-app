import { aiRoute, loadFile, UserError } from "@/lib/ai/route";
import { cached, cacheKey } from "@/lib/ai/cache";
import { fileBlocks, MATH_STYLE, structured } from "@/lib/ai/claude";
import { extractLocalText, isAudioVideo, isImage } from "@/lib/ai/extract";
import { OcrSchema, SummarySchema } from "@/lib/ai/schemas";
import { transcribe } from "@/lib/ai/transcribe";
import type { Json } from "@/lib/database.types";

export const maxDuration = 300;

/**
 * Turn a file into searchable text: PDF/Word/PowerPoint locally (free), photos and scans
 * with Claude (handwriting + maths OCR), audio/video with Whisper plus a Claude summary.
 */
export const POST = aiRoute(async ({ supabase, req }) => {
  const { fileId } = (await req.json()) as { fileId: string };
  const { file, bytes } = await loadFile(supabase, fileId);
  if (!bytes) throw new UserError("Links have no file to read. Paste the article text into a chapter instead.");
  const mime = file.mime_type ?? "";

  let update: { extracted_text: string; text_source: "pdf" | "docx" | "pptx" | "text" | "ocr" | "transcript"; transcript_segments?: Json; summary?: string };

  const local = await extractLocalText(file.name, mime, bytes).catch(() => null);
  if (local && local.text.replace(/--- (Page|Slide) \d+ ---/g, "").trim().length > 40) {
    update = { extracted_text: local.text, text_source: local.source };
  } else if (isImage(mime) || (local?.source === "pdf" && bytes.length < 30 * 1024 * 1024)) {
    // Photos, scans and image-only PDFs: read with Claude
    const blocks = fileBlocks({ mime, name: file.name, bytes })!;
    const { data } = await cached(supabase, "ocr", cacheKey(file.id, file.size_bytes), () =>
      structured({
        schema: OcrSchema,
        system: `You turn photos and scans of study material (often handwritten, with maths) into clean, editable notes. Transcribe faithfully; don't add content. Use Markdown headings and lists where the layout has them. ${MATH_STYLE}`,
        content: [...blocks, { type: "text", text: "Transcribe this into notes." }],
        effort: "low",
        mock: () => ({ text: "# Notes\nThe derivative of $x^2$ is $2x$." }),
      }),
    );
    update = { extracted_text: data.text, text_source: "ocr" };
  } else if (isAudioVideo(mime, file.name)) {
    const t = await transcribe(file.name, mime, bytes);
    const { data: s } = await cached(supabase, "summary", cacheKey(file.id, t.text.length), () =>
      structured({
        schema: SummarySchema,
        system: `You summarise university lecture transcripts for revision. Be concise and exam-focused. ${MATH_STYLE}`,
        content: [{ type: "text", text: `<transcript>\n${t.text}\n</transcript>\nSummarise this lecture: a short paragraph, then the key points.` }],
        effort: "low",
        mock: () => ({ summary: "Introduces the IS-LM model.", key_points: ["IS = goods market equilibrium"] }),
      }),
    );
    update = {
      extracted_text: t.text,
      text_source: "transcript",
      transcript_segments: t.segments,
      summary: `${s.summary}\n\n${s.key_points.map((k) => `• ${k}`).join("\n")}`,
    };
  } else {
    throw new UserError("This file type can't be read yet. Save Excel sheets as CSV or PDF, or zip archives as separate files.");
  }

  const { error } = await supabase.from("files").update(update).eq("id", file.id);
  if (error) throw error;
  return { ok: true, source: update.text_source, chars: update.extracted_text.length };
});
