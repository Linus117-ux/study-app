import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { AiNotConfiguredError, AiRefusedError } from "./claude";
import { TranscriptionNotConfiguredError } from "./transcribe";

type DB = Awaited<ReturnType<typeof createClient>>;

/** Wraps an AI route: requires sign-in and turns errors into readable JSON. */
export function aiRoute(handler: (ctx: { supabase: DB; userId: string; req: Request }) => Promise<Response | object>) {
  return async (req: Request) => {
    const supabase = await createClient();
    const { data } = await supabase.auth.getClaims();
    const userId = data?.claims?.sub;
    if (!userId) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    try {
      const out = await handler({ supabase, userId, req });
      return out instanceof Response ? out : NextResponse.json(out);
    } catch (e) {
      if (e instanceof AiNotConfiguredError || e instanceof TranscriptionNotConfiguredError) {
        return NextResponse.json({ error: e.message, code: "not_configured" }, { status: 503 });
      }
      if (e instanceof UserError) return NextResponse.json({ error: e.message }, { status: 400 });
      if (e instanceof AiRefusedError) return NextResponse.json({ error: e.message }, { status: 422 });
      if (e instanceof Anthropic.RateLimitError) return NextResponse.json({ error: "The AI is busy (rate limited). Try again in a minute." }, { status: 429 });
      if (e instanceof Anthropic.AuthenticationError) return NextResponse.json({ error: "The Anthropic API key is invalid." }, { status: 503 });
      if (e instanceof Anthropic.BadRequestError) return NextResponse.json({ error: `The AI rejected the request: ${e.message}` }, { status: 400 });
      if (e instanceof Anthropic.APIError) return NextResponse.json({ error: `AI service error (${e.status}). Try again.` }, { status: 502 });
      console.error(e);
      return NextResponse.json({ error: e instanceof Error ? e.message : "Something went wrong" }, { status: 500 });
    }
  };
}

export class UserError extends Error {}

/** Download a stored file the user owns (RLS-checked). */
export async function loadFile(supabase: DB, fileId: string) {
  const { data: file } = await supabase.from("files").select("*").eq("id", fileId).maybeSingle();
  if (!file) throw new UserError("File not found");
  if (file.kind !== "file" || !file.storage_path) return { file, bytes: null as Buffer | null };
  const { data, error } = await supabase.storage.from("study-files").download(file.storage_path);
  if (error || !data) throw new UserError("Couldn't download the file from storage");
  return { file, bytes: Buffer.from(await data.arrayBuffer()) };
}

/** All text the AI may use for a chapter (or a whole unit): notes, cards, questions. */
export async function notesContext(supabase: DB, scope: { chapterId?: string; unitId?: string }, maxChars = 600_000) {
  const chapterIds: string[] = [];
  let title = "";
  if (scope.chapterId) {
    const { data } = await supabase.from("chapters").select("id, title, units(name)").eq("id", scope.chapterId).maybeSingle();
    if (!data) throw new UserError("Chapter not found");
    chapterIds.push(data.id);
    title = `${data.units?.name} — ${data.title}`;
  } else if (scope.unitId) {
    const { data } = await supabase.from("units").select("name, chapters(id, archived_at)").eq("id", scope.unitId).maybeSingle();
    if (!data) throw new UserError("Unit not found");
    chapterIds.push(...(data.chapters ?? []).filter((c) => !c.archived_at).map((c) => c.id));
    title = data.name;
  }
  const filesQ = supabase.from("files").select("name, extracted_text, summary, chapter_id").not("extracted_text", "is", null);
  const [files, cards, questions] = await Promise.all([
    scope.chapterId ? filesQ.eq("chapter_id", scope.chapterId) : filesQ.eq("unit_id", scope.unitId!),
    supabase.from("flashcards").select("front, back").in("chapter_id", chapterIds).is("archived_at", null),
    supabase.from("questions").select("question, solution").in("chapter_id", chapterIds).is("archived_at", null),
  ]);
  const parts: string[] = [];
  for (const f of files.data ?? []) parts.push(`<document name="${f.name}">\n${f.summary ? `Summary: ${f.summary}\n\n` : ""}${f.extracted_text}\n</document>`);
  if (cards.data?.length) parts.push(`<flashcards>\n${cards.data.map((c) => `Q: ${c.front}\nA: ${c.back}`).join("\n\n")}\n</flashcards>`);
  if (questions.data?.length) parts.push(`<questions>\n${questions.data.map((q) => `Q: ${q.question}\nSolution: ${q.solution}`).join("\n\n")}\n</questions>`);
  let text = parts.join("\n\n");
  const truncated = text.length > maxChars;
  if (truncated) text = text.slice(0, maxChars);
  return { title, text, truncated, fileCount: files.data?.length ?? 0 };
}
