import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { countdownLabel, daysUntil } from "@/lib/dates";
import { requestClock } from "@/lib/request";
import { addDays, streak, weekStart } from "@/lib/planner";
import { accuracy, loadActivity, masteryColour, pct, sumMinutes } from "@/lib/stats";
import { PageHeader, Skeleton } from "@/components/PageHeader";

export const metadata = { title: "Progress" };

export default function ProgressPage() {
  return (
    <>
      <PageHeader title="Progress" back="/" subtitle="Measured by mastery, not hours." action={<Link href="/progress/week" className="btn-secondary text-xs">Weekly report</Link>} />
      <Suspense fallback={<Skeleton lines={6} />}>
        <Progress />
      </Suspense>
    </>
  );
}

async function Progress() {
  const supabase = await createClient();
  const { timeZone, today } = await requestClock();
  const [activity, units, progress, cats] = await Promise.all([
    loadActivity(supabase, timeZone, today, 90),
    supabase.from("units").select("id, name, colour, exam_date, chapters(id, title, in_scope, archived_at, position)").is("archived_at", null).order("position"),
    supabase.from("chapter_progress").select("chapter_id, mastery"),
    supabase.from("unit_cats").select("unit_id, title, date").gte("date", today).order("date"),
  ]);
  const mastery = new Map((progress.data ?? []).map((p) => [p.chapter_id!, Number(p.mastery ?? 0)]));
  const week = weekStart(today);
  const studyStreak = streak(activity.days, today);
  const total90 = sumMinutes(activity, addDays(today, -90), today) / 60;

  const rows = (units.data ?? []).map((u) => {
    const chapters = (u.chapters ?? []).filter((c) => !c.archived_at).sort((a, b) => a.position - b.position);
    const scoped = chapters.filter((c) => c.in_scope);
    const readiness = scoped.length ? scoped.reduce((s, c) => s + (mastery.get(c.id) ?? 0), 0) / scoped.length : null;
    const next = [
      ...(cats.data ?? []).filter((c) => c.unit_id === u.id).map((c) => ({ label: c.title, date: c.date })),
      ...(u.exam_date && daysUntil(u.exam_date, today) >= 0 ? [{ label: "Exam", date: u.exam_date }] : []),
    ].sort((a, b) => a.date.localeCompare(b.date))[0];
    const trend = [3, 2, 1, 0].map((w) => accuracy(activity, addDays(week, -7 * w), addDays(week, -7 * w + 6), u.id));
    return { u, chapters, readiness, next, hoursWeek: sumMinutes(activity, week, today, u.id) / 60, trend };
  });

  // Last 8 weeks of daily minutes, Monday-first columns
  const start = addDays(week, -7 * 7);
  const grid = Array.from({ length: 8 }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-3 gap-2">
        <Big value={String(studyStreak)} label="day streak" />
        <Big value={(sumMinutes(activity, week, today) / 60).toFixed(1)} label="hours this week" />
        <Big value={total90.toFixed(0)} label="hours (90 days)" />
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-zinc-500">All units</h2>
        <div className="card overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-zinc-500">
              <tr>
                <th className="px-3 py-2 font-medium">Unit</th>
                <th className="px-2 py-2 font-medium">Ready</th>
                <th className="px-2 py-2 font-medium">Next</th>
                <th className="px-2 py-2 font-medium">h/wk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {rows.map(({ u, readiness, next, hoursWeek }) => (
                <tr key={u.id}>
                  <td className="px-3 py-2">
                    <Link href={`/units/${u.id}`} className="flex items-center gap-2">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: u.colour }} />
                      <span className="truncate">{u.name}</span>
                    </Link>
                  </td>
                  <td className="px-2 py-2 font-medium tabular-nums" style={{ color: masteryColour(readiness) }}>
                    {readiness === null ? "—" : pct(readiness)}
                  </td>
                  <td className="px-2 py-2 text-xs whitespace-nowrap text-zinc-500">
                    {next ? `${next.label} ${countdownLabel(daysUntil(next.date, today)).toLowerCase()}` : "—"}
                  </td>
                  <td className="px-2 py-2 tabular-nums">{hoursWeek.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-1 text-xs text-zinc-500">Ready = average mastery of the chapters in exam scope.</p>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-zinc-500">Mastery heatmap</h2>
        <div className="card space-y-3">
          {rows.map(({ u, chapters }) => (
            <div key={u.id}>
              <p className="mb-1 text-xs text-zinc-500">{u.name}</p>
              <div className="flex flex-wrap gap-1">
                {chapters.length === 0 && <span className="text-xs text-zinc-400">No chapters</span>}
                {chapters.map((c) => {
                  const m = mastery.get(c.id) ?? 0;
                  return (
                    <Link
                      key={c.id}
                      href={`/chapters/${c.id}`}
                      title={`${c.title}: ${pct(m)}${c.in_scope ? "" : " (out of scope)"}`}
                      aria-label={`${c.title} ${pct(m)}`}
                      className={`flex h-8 min-w-8 items-center justify-center rounded-md px-1 text-[10px] font-semibold text-white ${c.in_scope ? "" : "opacity-40"}`}
                      style={{ background: masteryColour(m) }}
                    >
                      {Math.round(m * 100)}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
          <p className="text-xs text-zinc-500">Each square is a chapter (number = mastery %). Faded = outside exam scope.</p>
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-zinc-500">Accuracy trend (last 4 weeks)</h2>
        <ul className="card divide-y divide-zinc-100 p-0 text-sm dark:divide-zinc-800">
          {rows.map(({ u, trend }) => (
            <li key={u.id} className="flex items-center gap-3 px-3 py-2">
              <span className="min-w-0 flex-1 truncate">{u.name}</span>
              <span className="flex items-end gap-1" aria-label={`Accuracy by week: ${trend.map((t) => (t === null ? "none" : pct(t))).join(", ")}`}>
                {trend.map((t, i) => (
                  <span key={i} className="w-5 rounded-sm" style={{ height: t === null ? 3 : 4 + t * 24, background: t === null ? "#d4d4d8" : masteryColour(t) }} title={t === null ? "No attempts" : pct(t)} />
                ))}
              </span>
              <span className="w-10 text-right text-xs tabular-nums text-zinc-500">{trend[3] === null ? "—" : pct(trend[3])}</span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-zinc-500">Study days (8 weeks)</h2>
        <div className="card flex gap-1 overflow-x-auto">
          {grid.map((col, i) => (
            <div key={i} className="flex flex-col gap-1">
              {col.map((day) => {
                const m = activity.minutesByDay.get(day) ?? 0;
                const active = activity.days.has(day);
                const level = m >= 180 ? 4 : m >= 90 ? 3 : m >= 30 ? 2 : active ? 1 : 0;
                const colours = ["#e4e4e7", "#c7d2fe", "#818cf8", "#4f46e5", "#312e81"];
                return <span key={day} title={`${day}: ${m} min`} className="h-4 w-4 rounded-sm" style={{ background: day > today ? "transparent" : colours[level] }} />;
              })}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function Big({ value, label }: { value: string; label: string }) {
  return (
    <div className="card px-2 py-3 text-center">
      <p className="text-2xl font-bold tabular-nums">{value}</p>
      <p className="text-[11px] text-zinc-500">{label}</p>
    </div>
  );
}
