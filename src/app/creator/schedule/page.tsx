import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { loadClips } from "@/lib/creator/load";
import { PageHeader, Skeleton } from "@/components/PageHeader";
import { ScheduleList } from "@/components/creator/ScheduleList";

export const metadata = { title: "Posting schedule" };

export default function SchedulePage() {
  return (
    <>
      <PageHeader title="Schedule" back="/creator" subtitle="One schedule for Shorts, TikTok and Reels." />
      <Suspense fallback={<Skeleton lines={4} />}>
        <Loader />
      </Suspense>
    </>
  );
}

async function Loader() {
  const { clips, templates } = await loadClips(await createClient());
  return <ScheduleList clips={clips} templates={templates} />;
}
