import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, Skeleton } from "@/components/PageHeader";
import { TemplatesEditor } from "@/components/creator/TemplatesEditor";

export const metadata = { title: "Templates" };

export default function TemplatesPage() {
  return (
    <>
      <PageHeader title="Templates" back="/creator" subtitle="Title formats, caption style, hashtag sets and descriptions with a credit line." />
      <Suspense fallback={<Skeleton lines={3} />}>
        <Loader />
      </Suspense>
    </>
  );
}

async function Loader() {
  const supabase = await createClient();
  const { data } = await supabase.from("creator_templates").select("id, kind, name, body").order("kind").order("name");
  return <TemplatesEditor templates={data ?? []} />;
}
