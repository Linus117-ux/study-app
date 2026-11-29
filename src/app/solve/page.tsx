import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, Skeleton } from "@/components/PageHeader";
import { PhotoSolver } from "@/components/ai/PhotoSolver";

export const metadata = { title: "Photo solver" };

export default function SolvePage() {
  return (
    <>
      <PageHeader title="Photo solver" back="/" subtitle="Snap a question, get a worked solution, save it to the question bank." />
      <Suspense fallback={<Skeleton lines={2} />}>
        <Loader />
      </Suspense>
    </>
  );
}

async function Loader() {
  const supabase = await createClient();
  const { data: units } = await supabase
    .from("units")
    .select("id, name, chapters(id, title, archived_at, position)")
    .is("archived_at", null)
    .order("position");
  return (
    <PhotoSolver
      units={(units ?? []).map((u) => ({
        id: u.id,
        name: u.name,
        chapters: (u.chapters ?? []).filter((c) => !c.archived_at).sort((a, b) => a.position - b.position).map((c) => ({ id: c.id, title: c.title })),
      }))}
    />
  );
}
