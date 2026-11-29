import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, Skeleton } from "@/components/PageHeader";
import { ImportStudy } from "@/components/ImportStudy";

export const metadata = { title: "Import from AI chat" };

export default function ImportPage({ searchParams }: PageProps<"/import">) {
  return (
    <>
      <PageHeader title="Import from AI chat" back="/" subtitle="Make flashcards and questions with Claude or ChatGPT, then bring them in." />
      <Suspense fallback={<Skeleton lines={3} />}>
        <Loader searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Loader({ searchParams }: Pick<PageProps<"/import">, "searchParams">) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.from("units").select("id, name, chapters(id, title, archived_at, position)").is("archived_at", null).order("position");
  const units = (data ?? []).map((u) => ({
    id: u.id,
    name: u.name,
    chapters: (u.chapters ?? []).filter((c) => !c.archived_at).sort((a, b) => a.position - b.position).map((c) => ({ id: c.id, title: c.title })),
  }));
  return (
    <ImportStudy
      units={units}
      initialUnit={typeof sp.unit === "string" ? sp.unit : undefined}
      initialChapter={typeof sp.chapter === "string" ? sp.chapter : undefined}
    />
  );
}
