import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { countdownLabel, daysUntil, formatDate } from "@/lib/dates";
import { requestClock } from "@/lib/request";
import { ensureTodayPlan } from "@/lib/plan-server";
import { loadPlanRows } from "@/lib/plan-load";
import { streak, weekStart } from "@/lib/planner";
import { loadActivity, sumMinutes } from "@/lib/stats";
import { PlanList } from "@/components/PlanList";
import { Skeleton } from "@/components/PageHeader";
import { GearIcon, TimerIcon } from "@/components/icons";

const SHORTCUTS = [
  { href: "/import", label: "Import from AI chat" },
  { href: "/plan", label: "Study plan" },
  { href: "/progress", label: "Progress" },
  { href: "/progress/week", label: "Weekly report" },
  { href: "/focus", label: "Focus control" },
  { href: "/tools", label: "Unit tools" },
  { href: "/creator", label: "Channel" },
  { href: "/solve", label: "Photo solver" },
  { href: "/search", label: "Search" },
  { href: "/settings", label: "Settings" },
];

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

      <Suspense fallback={<div className="mt-5"><Skeleton lines={5} /></div>}>
        <Today />
      </Suspense>
    </>
  );
}

async function Today() {
  const supabase = await createClient();
  const { now, timeZone, today } = await requestClock();
  const nowIso = now.toISOString();
  await ensureTodayPlan(supabase, today, nowIso);
  // Keep the stored time zone in step with this device (devices use it for "today" and bedtime).
  const { data: tzRow } = await supabase.from("settings").select("timezone, bedtime_start, exam_bedtime_start").maybeSingle();
  if (tzRow && tzRow.timezone !== timeZone && timeZone !== "UTC") await supabase.from("settings").update({ timezone: timeZone }).not("user_id", "is", null);

  const [plan, activity, due, mistakes, units, cats, settings, progress] = await Promise.all([
    loadPlanRows(supabase, today),
    loadActivity(supabase, timeZone, today, 60),
    supabase
      .from("flashcards")
      .select("id, chapters!inner(archived_at, units!inner(archived_at))", { count: "exact", head: true })
      .is("archived_at", null)
      .is("chapters.archived_at", null)
      .is("chapters.units.archived_at", null)
      .lte("due", nowIso),
    supabase.from("mistakes").select("id", { count: "exact", head: true }).is("resolved_at", null).lte("due_at", nowIso),
    supabase.from("units").select("id, name, colour, exam_date").is("archived_at", null).order("position"),
    supabase.from("unit_cats").select("unit_id, title, date").gte("date", today).order("date"),
    supabase.from("settings").select("weekly_goal_hours").maybeSingle(),
    supabase.from("chapter_progress").select("unit_id, n_cards, n_questions"),
  ]);

  const minutesToday = activity.minutesByDay.get(today) ?? 0;
  const week = weekStart(today);
  const weekHours = sumMinutes(activity, week, today) / 60;
  const goalHours = Number(settings.data?.weekly_goal_hours ?? 20);
  const studyStreak = streak(activity.days, today);

  const countdowns = (units.data ?? [])
    .map((u) => {
      const events = [
        ...(cats.data ?? []).filter((c) => c.unit_id === u.id).map((c) => ({ label: c.title, date: c.date })),
        ...(u.exam_date && daysUntil(u.exam_date, today) >= 0 ? [{ label: "Exam", date: u.exam_date }] : []),
      ].sort((a, b) => a.date.localeCompare(b.date));
      return { unit: u, next: events[0] };
    })
    .sort((a, b) => (a.next?.date ?? "9999").localeCompare(b.next?.date ?? "9999"));

  // Nudges: units with material or an assessment within 30 days, untouched for 4+ days
  const hasMaterial = new Set((progress.data ?? []).filter((p) => (p.n_cards ?? 0) + (p.n_questions ?? 0) > 0).map((p) => p.unit_id));
  const nudges = countdowns
    .filter(({ unit, next }) => hasMaterial.has(unit.id) || (next && daysUntil(next.date, today) <= 30))
    .map(({ unit }) => {
      const last = activity.lastTouchByUnit.get(unit.id);
      const idle = last ? daysUntil(today, last) : null;
      return { unit, idle };
    })
    .filter((n) => n.idle === null ? hasMaterial.has(n.unit.id) : n.idle >= 4)
    .slice(0, 3);

  // Wind-down reminder in the 30 minutes before bedtime
  const localHm = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hour12: false }).format(now);
  const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const bedStart = tzRow?.bedtime_start ?? "23:00";
  const minsToBed = (toMin(bedStart) - toMin(localHm) + 1440) % 1440;
  const windDown = minsToBed > 0 && minsToBed <= 30;

  const planLeft = plan.filter((p) => p.status === "todo").reduce((s, p) => s + Math.max(0, p.minutes - p.done_minutes), 0);

  return (
    <div className="mt-5 space-y-5">
      <section className="grid grid-cols-4 gap-2">
        <Stat href="/review" value={due.count ?? 0} label="Cards due" highlight={(due.count ?? 0) > 0} />
        <Stat href="/mistakes" value={mistakes.count ?? 0} label="Mistakes" highlight={(mistakes.count ?? 0) > 0} />
        <Stat href="/progress" value={minutesToday} label="Min today" />
        <Stat href="/progress" value={studyStreak} label="Day streak" />
      </section>

      {windDown && (
        <p className="rounded-xl bg-indigo-50 p-3 text-sm text-indigo-900 dark:bg-indigo-500/10 dark:text-indigo-200">
          🌙 Wind down: bedtime lock starts in {minsToBed} min. Finish this block, review a few cards, then put the phone away.
        </p>
      )}

      <section>
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="text-sm font-semibold text-zinc-500">Today&apos;s plan</h2>
          <Link href="/plan" className="text-xs text-indigo-600 dark:text-indigo-400">
            {planLeft > 0 ? `${Math.round(planLeft / 6) / 10} h left · ` : ""}Full plan →
          </Link>
        </div>
        <PlanList items={plan} compact />
      </section>

      <section className="card">
        <div className="flex items-baseline justify-between text-sm">
          <span className="font-medium">This week</span>
          <span className="text-zinc-500">{weekHours.toFixed(1)} / {goalHours} h</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
          <div className="h-full rounded-full bg-indigo-600" style={{ width: `${Math.min(100, (weekHours / Math.max(goalHours, 0.1)) * 100)}%` }} />
        </div>
      </section>

      {nudges.length > 0 && (
        <section className="space-y-2">
          {nudges.map(({ unit, idle }) => (
            <Link key={unit.id} href={`/units/${unit.id}`} className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: unit.colour }} />
              {idle === null ? `${unit.name} not studied yet` : `${unit.name} not touched in ${idle} days`}
            </Link>
          ))}
        </section>
      )}

      <section className="grid grid-cols-2 gap-2">
        {SHORTCUTS.map((s) => (
          <Link key={s.href} href={s.href} className="card py-3 text-center text-sm font-medium">{s.label}</Link>
        ))}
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
    <Link href={href} className="card flex flex-col items-center px-1 py-3 text-center">
      <span className={`text-2xl font-bold tabular-nums ${highlight ? "text-indigo-600 dark:text-indigo-400" : ""}`}>{value}</span>
      <span className="text-[11px] text-zinc-500">{label}</span>
    </Link>
  );
}
