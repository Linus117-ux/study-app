import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, Skeleton } from "@/components/PageHeader";
import { SawSomething } from "@/components/creator/SawSomething";
import { SourceCard, type Source } from "@/components/creator/SourceCard";

export const metadata = { title: "Source inbox" };

export default function InboxPage({ searchParams }: PageProps<"/creator/inbox">) {
  return (
    <>
      <PageHeader title="Source inbox" back="/creator" subtitle="Streams, trailers and videos to clip, with timestamps and credits." />
      <Suspense fallback={<Skeleton lines={4} />}>
        <Inbox searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Inbox({ searchParams }: Pick<PageProps<"/creator/inbox">, "searchParams">) {
  const sp = await searchParams;
  const status = sp.show === "used" ? "used" : sp.show === "archived" ? "archived" : "inbox";
  const supabase = await createClient();
  const { data } = await supabase
    .from("creator_sources")
    .select("*, moments:source_moments(id, start_seconds, end_seconds, note)")
    .eq("status", status)
    .order("is_news", { ascending: false })
    .order("created_at", { ascending: false });
  const sources = (data ?? []).map((s) => ({ ...s, moments: [...(s.moments ?? [])].sort((a, b) => a.start_seconds - b.start_seconds) })) as Source[];
  return (
    <div className="space-y-3">
      <SawSomething />
      <div className="flex gap-2 text-sm">
        {["inbox", "used", "archived"].map((s) => (
          <a key={s} href={`/creator/inbox${s === "inbox" ? "" : `?show=${s}`}`} className={`chip px-3 py-1.5 capitalize ${status === s ? "bg-indigo-600 text-white" : "bg-zinc-100 dark:bg-zinc-800"}`}>{s}</a>
        ))}
      </div>
      <ul className="space-y-2">
        {sources.length === 0 && <li className="card text-center text-sm text-zinc-500">Nothing here.</li>}
        {sources.map((s) => <SourceCard key={s.id} s={s} />)}
      </ul>
    </div>
  );
}
