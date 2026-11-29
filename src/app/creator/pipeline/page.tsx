import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { loadClips } from "@/lib/creator/load";
import { PageHeader, Skeleton } from "@/components/PageHeader";
import { PipelineBoard } from "@/components/creator/PipelineBoard";

export const metadata = { title: "Clip pipeline" };

export default function PipelinePage() {
  return (
    <>
      <PageHeader title="Pipeline" back="/creator" subtitle="Found → clipped → edited → captioned → posted" />
      <Suspense fallback={<Skeleton lines={4} />}>
        <Board />
      </Suspense>
    </>
  );
}

async function Board() {
  const { clips, templates } = await loadClips(await createClient());
  return <PipelineBoard clips={clips} templates={templates} />;
}
