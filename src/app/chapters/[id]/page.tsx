import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { FileManager } from "@/components/FileManager";
import { FlashcardManager } from "@/components/FlashcardManager";
import { OrderedList } from "@/components/OrderedList";
import { PageHeader, Skeleton } from "@/components/PageHeader";
import { QuestionManager } from "@/components/QuestionManager";
import { StatusSelect } from "@/components/StatusSelect";
import { Tabs } from "@/components/Tabs";
import { ChapterAi } from "@/components/ai/ChapterAi";
import { masteryColour, pct } from "@/lib/stats";

export default function ChapterPage({ params }: PageProps<"/chapters/[id]">) {
  return (
    <Suspense fallback={<Skeleton lines={5} />}>
      <Chapter params={params} />
    </Suspense>
  );
}

async function Chapter({ params }: Pick<PageProps<"/chapters/[id]">, "params">) {
  const { id } = await params;
  const supabase = await createClient();
  const now = new Date().toISOString();
  const [{ data: chapter }, { data: topics }, { data: cards }, { data: questions }, { data: mistakes }, { data: files }, { data: settings }, { data: progress }] =
    await Promise.all([
      supabase.from("chapters").select("*, units(id, name, colour)").eq("id", id).maybeSingle(),
      supabase.from("topics").select("id, title, archived_at").eq("chapter_id", id).order("position"),
      supabase.from("flashcards").select("*").eq("chapter_id", id).is("archived_at", null).order("created_at"),
      supabase.from("questions").select("*").eq("chapter_id", id).is("archived_at", null).order("created_at"),
      supabase.from("mistakes").select("question_id, questions!inner(chapter_id)").eq("questions.chapter_id", id).is("resolved_at", null),
      supabase.from("files").select("*").eq("chapter_id", id).order("created_at", { ascending: false }),
      supabase.from("settings").select("max_upload_mb").maybeSingle(),
      supabase.from("chapter_progress").select("mastery").eq("chapter_id", id).maybeSingle(),
    ]);
  if (!chapter || !chapter.units) notFound();

  const open = new Set((mistakes ?? []).map((m) => m.question_id));
  const dueCount = (cards ?? []).filter((c) => c.due <= now).length;

  return (
    <>
      <PageHeader
        title={chapter.title}
        back={`/units/${chapter.units.id}`}
        colour={chapter.units.colour}
        subtitle={
          <>
            <Link href={`/units/${chapter.units.id}`} className="hover:underline">{chapter.units.name}</Link>
            {" · "}
            <span style={{ color: masteryColour(Number(progress?.mastery ?? 0)) }}>{pct(Number(progress?.mastery ?? 0))} mastered</span>
            {!chapter.in_scope && " · not in exam scope"}
          </>
        }
        action={<StatusSelect chapterId={chapter.id} status={chapter.status} locked={chapter.status_locked} />}
      />
      {chapter.archived_at && <p className="mb-4 rounded-xl bg-amber-100 p-3 text-sm text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">This chapter is archived. Restore it from the unit page.</p>}
      <Tabs
        tabs={[
          { key: "cards", label: `Cards (${cards?.length ?? 0})`, content: <FlashcardManager chapterId={chapter.id} unitId={chapter.units.id} cards={cards ?? []} dueCount={dueCount} /> },
          {
            key: "questions",
            label: `Questions (${questions?.length ?? 0})`,
            content: <QuestionManager chapterId={chapter.id} unitId={chapter.units.id} questions={(questions ?? []).map((q) => ({ ...q, openMistake: open.has(q.id) }))} />,
          },
          {
            key: "ai",
            label: "AI tutor",
            content: (
              <ChapterAi chapterId={chapter.id} chapterTitle={chapter.title}
                topics={(topics ?? []).filter((t) => !t.archived_at).map((t) => t.title)} />
            ),
          },
          {
            key: "topics",
            label: "Topics",
            content: (
              <OrderedList table="topics" parentId={chapter.id} noun="topic"
                items={(topics ?? []).map((t) => ({ id: t.id, label: t.title, archived: !!t.archived_at }))} />
            ),
          },
          {
            key: "files",
            label: `Files (${files?.length ?? 0})`,
            content: (
              <FileManager unitId={chapter.units.id} chapterId={chapter.id} chapters={[{ id: chapter.id, title: chapter.title }]}
                files={files ?? []} maxMb={settings?.max_upload_mb ?? 50} />
            ),
          },
        ]}
      />
    </>
  );
}
