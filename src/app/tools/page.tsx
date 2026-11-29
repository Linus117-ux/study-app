import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { TOOLS, toolsForUnit, type ToolKey } from "@/lib/tools/catalog";
import { PageHeader, Skeleton } from "@/components/PageHeader";

export const metadata = { title: "Tools" };

const STANDALONE: ToolKey[] = ["tvm", "distributions", "grapher", "de", "islm", "adas", "journals", "consolidation", "ifrs", "presentation", "generator"];

export default function ToolsPage() {
  return (
    <>
      <PageHeader title="Tools" back="/" subtitle="Calculators, simulators and drills for each unit." />
      <Suspense fallback={<Skeleton lines={6} />}>
        <Hub />
      </Suspense>
    </>
  );
}

async function Hub() {
  const supabase = await createClient();
  const { data: units } = await supabase.from("units").select("id, name, colour").is("archived_at", null).order("position");
  return (
    <div className="space-y-6">
      <section>
        <h2 className="mb-2 text-sm font-semibold text-zinc-500">By unit</h2>
        <ul className="card divide-y divide-zinc-100 p-0 dark:divide-zinc-800">
          {(units ?? []).map((u) => (
            <li key={u.id}>
              <Link href={`/units/${u.id}/tools`} className="flex items-center gap-3 px-4 py-3">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: u.colour }} />
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{u.name}</span>
                  <span className="block truncate text-xs text-zinc-500">{toolsForUnit(u.name).tools.map((t) => TOOLS[t].title).join(" · ")}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="mb-2 text-sm font-semibold text-zinc-500">All tools</h2>
        <div className="grid grid-cols-2 gap-2">
          {STANDALONE.map((t) => (
            <Link key={t} href={`/tools/${t}`} className="card p-3">
              <p className="text-sm font-medium">{TOOLS[t].title}</p>
              <p className="text-xs text-zinc-500">{TOOLS[t].blurb}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
