import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, Skeleton } from "@/components/PageHeader";
import { ChannelStats } from "@/components/creator/ChannelStats";

export const metadata = { title: "Channel stats" };

export default function StatsPage() {
  return (
    <>
      <PageHeader title="Channel stats" back="/creator" />
      <Suspense fallback={<Skeleton lines={3} />}>
        <Loader />
      </Suspense>
    </>
  );
}

async function Loader() {
  const supabase = await createClient();
  const { data } = await supabase.from("clips").select("youtube_video_id, type").not("youtube_video_id", "is", null);
  return <ChannelStats clipTypes={Object.fromEntries((data ?? []).map((c) => [c.youtube_video_id!, c.type]))} />;
}
