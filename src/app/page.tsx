import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { countdownLabel, daysUntil, formatDate, localDate } from "@/lib/dates";
import { requestClock } from "@/lib/request";
import { Skeleton } from "@/components/PageHeader";
import { GearIcon, TimerIcon } from "@/components/icons";

export default function HomePage() {
  return (
    <>
      <header className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-sm text-zinc-500">Today</p>
          <h1 className="text-2xl font-bold">Study goals first</h1>
        </div>
        <Link href="/settings" className="btn-icon" aria-label="Settings">
          <GearIcon className="h-5 w-5" />
        </Link>
      </header>

      <Link
        href="/timer"
        className="flex items-center justify-center gap-3 rounded-3xl bg-indigo-600 py-7 text-xl font-semibold text-white shadow-lg shadow-indigo-600/20 active:scale-[0.99]"
      >
        <TimerIcon className="h-7 w-7" />
        Start session
      </Link>

      <Suspense fallback={<div className="mt-5"><Skeleton lines={4} /></div>}>
        <Today />
      </Suspense>
    </>
  );
}

async function Today() {
  const supabase = await createClient();
  const { now, timeZone, today } = await requestClock();
  const nowIso = now.toISOString();

  const [due, mistakes, sessions, units, cats] = await Promise.all([
    supabase
      .from("flashcards")
      .select("id, chapters!inner(archived_at, units!inner(archived_at))", { count: "exact", head: true })
      .is("archived_at", null)
      .is("chapters.archived_at", null)
      .is("chapters.units.archived_at", null)
      .lte("due", nowIso),
    supabase
      .from("mistakes")
      .select("id", { count: "exact", head: true })
      .is("resolved_at", null)
      .lte("due_at", nowIso),
    supabase
      .from("study_sessions")
      .select("focus_minutes, started_at")
      .gte("started_at", new Date(now.getTime() - 36 * 3_600_000).toISOString()),
    supabase.from("units").select("id, name, colour, exam_date").is("archived_at", null).order("position"),
    supabase.from("unit_cats").select("unit_id, title, date").gte("date", today).order("date"),
  ]);

  const minutesToday = (sessions.data ?? [])
    .filter((r) => localDate(new Date(r.started_at), timeZone) === today)
    .reduce((s, r) => s + r.focus_minutes, 0);

  const countdowns = (units.data ?? [])
    .map((u) => {
      const events = [
        ...(cats.data ?? []).filter((c) => c.unit_id === u.id).map((c) => ({ label: c.title, date: c.date })),
        ...(u.exam_date && daysUntil(u.exam_date, today) >= 0 ? [{ label: "Exam", date: u.exam_date }] : []),
      ].sort((a, b) => a.date.localeCompare(b.date));
      return { unit: u, next: events[0], exam: u.exam_date };
    })
    .sort((a, b) => (a.next?.date ?? "9999").localeCompare(b.next?.date ?? "9999"));

  return (
    <div className="mt-5 space-y-5">
      <section className="grid grid-cols-3 gap-3">
        <Stat href="/review" value={due.count ?? 0} label="Cards due" highlight={(due.count ?? 0) > 0} />
        <Stat href="/mistakes" value={mistakes.count ?? 0} label="Mistakes due" highlight={(mistakes.count ?? 0) > 0} />
        <Stat href="/timer" value={minutesToday} label="Minutes today" />
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-zinc-500">Exam countdowns</h2>
        <ul className="card divide-y divide-zinc-100 p-0 dark:divide-zinc-800">
          {countdowns.map(({ unit, next }) => {
            const days = next ? daysUntil(next.date, today) : null;
            return (
              <li key={unit.id}>
                <Link href={`/units/${unit.id}`} className="flex items-center gap-3 px-4 py-3">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: unit.colour }} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{unit.name}</span>
                    <span className="block text-xs text-zinc-500">
                      {next ? `${next.label} · ${formatDate(next.date)}` : "No dates set — tap to add"}
                    </span>
                  </span>
                  {days !== null && (
                    <span
                      className={`chip ${
                        days <= 7
                          ? "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300"
                          : days <= 21
                            ? "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                            : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                      }`}
                    >
                      {countdownLabel(days)}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

function Stat({ href, value, label, highlight }: { href: string; value: number; label: string; highlight?: boolean }) {
  return (
    <Link href={href} className="card flex flex-col items-center px-2 py-3 text-center">
      <span className={`text-2xl font-bold tabular-nums ${highlight ? "text-indigo-600 dark:text-indigo-400" : ""}`}>{value}</span>
      <span className="text-xs text-zinc-500">{label}</span>
    </Link>
  );
}
