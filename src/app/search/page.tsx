import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, Skeleton } from "@/components/PageHeader";

export const metadata = { title: "Search" };

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <>
      <PageHeader title="Search" back="/" subtitle="Cards, questions, chapters and the text inside your files and recordings." />
      <Suspense fallback={<Skeleton lines={4} />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const KIND_LABEL: Record<string, string> = { card: "Card", question: "Question", file: "File", chapter: "Chapter" };

async function Results({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const supabase = await createClient();
  const { data } = q ? await supabase.rpc("search_all", { q }) : { data: [] };
  const hrefFor = (r: { kind: string; id: string; chapter_id: string | null; unit_id: string | null }) =>
    r.kind === "file" ? `/files/${r.id}` : r.chapter_id ? `/chapters/${r.chapter_id}` : `/units/${r.unit_id}`;
  return (
    <div className="space-y-4">
      <form action="/search" className="flex gap-2">
        <input name="q" defaultValue={q} className="input" placeholder="e.g. WACC, Poisson, Carlill" aria-label="Search" autoFocus />
        <button className="btn-primary shrink-0">Search</button>
      </form>
      {q && <p className="text-sm text-zinc-500">{data?.length ?? 0} result{data?.length === 1 ? "" : "s"}</p>}
      <ul className="space-y-2">
        {(data ?? []).map((r) => (
          <li key={`${r.kind}-${r.id}`}>
            <Link href={hrefFor(r)} className="card block p-3">
              <span className="chip mb-1 bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">{KIND_LABEL[r.kind] ?? r.kind}</span>
              <p className="truncate text-sm font-medium">{r.title}</p>
              {r.snippet && <p className="line-clamp-2 text-xs text-zinc-500" dangerouslySetInnerHTML={{ __html: escapeKeepBold(r.snippet) }} />}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ts_headline wraps matches in <b>…</b>; escape everything else.
function escapeKeepBold(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/&lt;b&gt;/g, "<b>").replace(/&lt;\/b&gt;/g, "</b>");
}
