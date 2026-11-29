import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { requestClock } from "@/lib/request";
import { statusLabel } from "@/lib/types";
import { pct } from "@/lib/stats";
import { ScopeEditor } from "@/components/ScopeEditor";
import { SyllabusImport } from "@/components/ai/SyllabusImport";
import { NotesChat } from "@/components/ai/NotesChat";
import { FileManager } from "@/components/FileManager";
import { OrderedList } from "@/components/OrderedList";
import { PageHeader, Skeleton } from "@/components/PageHeader";
import { UnitDetails } from "@/components/UnitDetails";

export default function UnitPage({ params }: PageProps<"/units/[id]">) {
  return (
    <Suspense fallback={<><PageHeader title="…" back="/units" /><Skeleton lines={5} /></>}>
      <Unit params={params} />
    </Suspense>
  );
}

async function Unit({ params }: Pick<PageProps<"/units/[id]">, "params">) {
  const { id } = await params;
  const supabase = await createClient();
  const { today } = await requestClock();
  const [{ data: unit }, { data: cats }, { data: chapters }, { data: files }, { data: settings }, { data: cards }, { data: questions }, { data: progress }] =
    await Promise.all([
      supabase.from("units").select("*").eq("id", id).maybeSingle(),
      supabase.from("unit_cats").select("*").eq("unit_id", id).order("date"),
      supabase.from("chapters").select("id, title, status, archived_at, in_scope").eq("unit_id", id).order("position"),
      supabase.from("files").select("*").eq("unit_id", id).order("created_at", { ascending: false }),
      supabase.from("settings").select("max_upload_mb").maybeSingle(),
      supabase.from("flashcards").select("chapter_id, chapters!inner(unit_id)").eq("chapters.unit_id", id).is("archived_at", null),
      supabase.from("questions").select("chapter_id, chapters!inner(unit_id)").eq("chapters.unit_id", id).is("archived_at", null),
      supabase.from("chapter_progress").select("chapter_id, mastery").eq("unit_id", id),
    ]);
  const mastery = new Map((progress ?? []).map((p) => [p.chapter_id!, Number(p.mastery ?? 0)]));
  if (!unit) notFound();

  const count = (rows: { chapter_id: string }[] | null, chapterId: string) =>
    (rows ?? []).filter((r) => r.chapter_id === chapterId).length;
  const meta: Record<string, string> = {};
  for (const c of chapters ?? []) {
    const n = count(cards, c.id);
    const q = count(questions, c.id);
    meta[c.id] = `${pct(mastery.get(c.id) ?? 0)} · ${statusLabel(c.status)} · ${n} card${n === 1 ? "" : "s"} · ${q} q${c.in_scope ? "" : " · not in scope"}`;
  }
  const activeChapters = (chapters ?? []).filter((c) => !c.archived_at);

  return (
    <>
      <PageHeader
        title={unit.name}
        back="/units"
        colour={unit.colour}
        subtitle={unit.archived_at ? "Archived" : unit.code}
        action={<Link href={`/units/${unit.id}/tools`} className="btn-secondary min-h-9 px-3 text-xs">Tools</Link>}
      />
      <div className="space-y-6">
        <UnitDetails unit={unit} cats={cats ?? []} today={today} />

        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-zinc-500">Chapters</h2>
          <ScopeEditor chapters={activeChapters.map((c) => ({ id: c.id, title: c.title, in_scope: c.in_scope }))} />
          <OrderedList
            table="chapters"
            parentId={unit.id}
            noun="chapter"
            hrefBase="/chapters/"
            meta={meta}
            items={(chapters ?? []).map((c) => ({ id: c.id, label: c.title, archived: !!c.archived_at }))}
          />
          <Link href={`/import?unit=${unit.id}`} className="btn-secondary w-full">Import flashcards &amp; questions from an AI chat</Link>
          <SyllabusImport
            unitId={unit.id}
            existingCount={(chapters ?? []).length}
            files={(files ?? []).filter((f) => f.kind === "file" && /pdf|image/.test(f.mime_type ?? "")).map((f) => ({ id: f.id, name: f.name }))}
          />
        </section>

        <details className="card">
          <summary className="cursor-pointer text-sm font-medium">Ask this unit&apos;s notes (AI)</summary>
          <div className="mt-3"><NotesChat unitId={unit.id} /></div>
        </details>

        <section>
          <h2 className="mb-2 text-sm font-semibold text-zinc-500">Files and links</h2>
          <FileManager
            unitId={unit.id}
            chapters={activeChapters.map((c) => ({ id: c.id, title: c.title }))}
            files={files ?? []}
            maxMb={settings?.max_upload_mb ?? 50}
          />
        </section>
      </div>
    </>
  );
}
