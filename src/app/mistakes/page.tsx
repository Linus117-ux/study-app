import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { requestClock } from "@/lib/request";
import { MathText } from "@/components/MathText";
import { PageHeader, Skeleton } from "@/components/PageHeader";

export const metadata = { title: "Mistake log" };

export default function MistakesPage() {
  return (
    <>
      <PageHeader title="Mistake log" subtitle="Wrong answers come back until you get them right 3 times in a row." />
      <Suspense fallback={<Skeleton lines={4} />}>
        <Mistakes />
      </Suspense>
    </>
  );
}

async function Mistakes() {
  const supabase = await createClient();
  const { now, timeZone } = await requestClock();
  const [{ data: open }, { count: resolved }] = await Promise.all([
    supabase
      .from("mistakes")
      .select("id, due_at, wrong_count, correct_streak, last_wrong_at, questions!inner(id, question, chapters!inner(id, title, units!inner(name, colour)))")
      .is("resolved_at", null)
      .order("due_at"),
    supabase.from("mistakes").select("id", { count: "exact", head: true }).not("resolved_at", "is", null),
  ]);
  const due = (open ?? []).filter((m) => new Date(m.due_at) <= now);

  return (
    <div className="space-y-4">
      <Link href="/practice" className={`btn-primary w-full min-h-14 text-base ${due.length ? "" : "pointer-events-none opacity-50"}`} aria-disabled={!due.length}>
        {due.length ? `Practise ${due.length} due mistake${due.length === 1 ? "" : "s"}` : "No mistakes due right now"}
      </Link>
      <p className="text-sm text-zinc-500">
        {open?.length ?? 0} open · {resolved ?? 0} cleared
      </p>
      <ul className="space-y-2">
        {(open ?? []).map((m) => {
          const q = m.questions;
          const isDue = new Date(m.due_at) <= now;
          return (
            <li key={m.id} className="card p-3">
              <Link href={`/chapters/${q.chapters.id}`} className="block">
                <p className="flex items-center gap-1.5 text-xs text-zinc-500">
                  <span className="h-2 w-2 rounded-full" style={{ background: q.chapters.units.colour }} />
                  {q.chapters.units.name} · {q.chapters.title}
                </p>
                <MathText text={q.question.length > 240 ? q.question.slice(0, 240) + "…" : q.question} className="mt-1 text-sm" />
                <p className="mt-2 flex flex-wrap gap-2 text-xs">
                  <span className="chip bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">{m.correct_streak}/3 right</span>
                  <span className="chip bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">wrong {m.wrong_count}×</span>
                  <span className={`chip ${isDue ? "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300" : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"}`}>
                    {isDue ? "Due now" : `Back ${new Date(m.due_at).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", timeZone })}`}
                  </span>
                </p>
              </Link>
            </li>
          );
        })}
        {(open?.length ?? 0) === 0 && <li className="card text-center text-sm text-zinc-500">No open mistakes. Nice.</li>}
      </ul>
    </div>
  );
}
