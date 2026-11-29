import type Anthropic from "@anthropic-ai/sdk";
import { aiRoute, notesContext, UserError } from "@/lib/ai/route";
import { logUsage } from "@/lib/ai/cache";
import { MATH_STYLE, streamText } from "@/lib/ai/claude";

export const maxDuration = 300;

/** Chat that answers only from the chapter's (or unit's) notes. Streams plain text. */
export const POST = aiRoute(async ({ supabase, req }) => {
  const body = (await req.json()) as { chapterId?: string; unitId?: string; messages: { role: "user" | "assistant"; content: string }[] };
  if (!body.messages?.length || body.messages.at(-1)!.role !== "user") throw new UserError("Ask a question.");
  const notes = await notesContext(supabase, { chapterId: body.chapterId, unitId: body.unitId });
  if (!notes.text) throw new UserError("There are no notes here yet. Upload files and use “Extract text”, or add cards and questions first.");

  const system: Anthropic.Beta.BetaTextBlockParam[] = [
    {
      type: "text",
      text: `You are a study assistant for "${notes.title}". Answer ONLY from the course material below. If the material doesn't cover the question, say so plainly and suggest what to look up — don't answer from general knowledge. Name the document (and page/slide if shown) you used. Keep answers short and exam-focused. ${MATH_STYLE}`,
    },
    // The notes are the large, stable part of every request in a conversation: cache them.
    { type: "text", text: `<course_material>\n${notes.text}\n</course_material>`, cache_control: { type: "ephemeral" } },
  ];
  const encoder = new TextEncoder();
  const gen = streamText({
    system,
    messages: body.messages.slice(-20).map((m) => ({ role: m.role, content: m.content })),
    effort: "low",
    onDone: (usage) => void logUsage(supabase, "chat", usage),
    mock: () => "According to your notes (Week 3 slides), the IS curve shows combinations of $Y$ and $r$ where the goods market clears.",
  });
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { value, done } = await gen.next();
        if (done) {
          if (notes.truncated) controller.enqueue(encoder.encode("\n\n(Note: your notes are very long, so only the first part was searched.)"));
          controller.close();
        } else controller.enqueue(encoder.encode(value));
      } catch (e) {
        controller.enqueue(encoder.encode(`\n\n(Error: ${e instanceof Error ? e.message : "AI request failed"})`));
        controller.close();
      }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
});
