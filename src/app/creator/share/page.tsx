import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { requestClock } from "@/lib/request";
import { extractUrl, platformOf } from "@/lib/creator/util";
import { PageHeader, Skeleton } from "@/components/PageHeader";

export const metadata = { title: "Saved" };

/** Target of the phone's Share menu (PWA share_target): saves the link to the channel inbox. */
export default function SharePage({ searchParams }: PageProps<"/creator/share">) {
  return (
    <>
      <PageHeader title="Save to channel inbox" back="/creator" />
      <Suspense fallback={<Skeleton lines={1} />}>
        <Save searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Save({ searchParams }: Pick<PageProps<"/creator/share">, "searchParams">) {
  const sp = await searchParams;
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : null);
  const url = extractUrl(get("url"), get("text"), get("title"));
  if (!url) return <p className="card text-sm">No link found in what was shared.</p>;
  const supabase = await createClient();
  const { now } = await requestClock();
  // Avoid duplicates if the share is opened twice
  const { data: existing } = await supabase.from("creator_sources").select("id").eq("url", url).gte("created_at", new Date(now.getTime() - 10 * 60_000).toISOString()).maybeSingle();
  if (!existing) {
    const title = get("title");
    await supabase.from("creator_sources").insert({ url, title: title && title !== url ? title : null, platform: platformOf(url) });
  }
  return (
    <div className="card space-y-3 text-center">
      <p className="text-lg font-semibold">Saved ✓</p>
      <p className="truncate text-sm text-zinc-500">{url}</p>
      <p className="text-sm">It&apos;s in your inbox for the next channel session. Back to studying!</p>
      <div className="flex justify-center gap-2">
        <Link href="/" className="btn-primary">Back to study</Link>
        <Link href="/creator/inbox" className="btn-secondary">Open inbox</Link>
      </div>
    </div>
  );
}
