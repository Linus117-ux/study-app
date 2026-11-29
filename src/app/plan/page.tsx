import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/dates";
import { requestClock } from "@/lib/request";
import { ensureTodayPlan, loadPlannerInput } from "@/lib/plan-server";
import { loadPlanRows } from "@/lib/plan-load";
import { buildWeekPreview, KIND_LABEL } from "@/lib/planner";
import { PlanList } from "@/components/PlanList";
import { PageHeader, Skeleton } from "@/components/PageHeader";
import { RebuildPlan } from "@/components/RebuildPlan";
import { CopyField } from "@/components/CopyField";

export const metadata = { title: "Study plan" };

export default function PlanPage() {
  return (
    <>
      <PageHeader title="Study plan" back="/" subtitle="Built from exam dates, exam scope, credits and mastery." />
      <Suspense fallback={<Skeleton lines={5} />}>
        <Plan />
      </Suspense>
    </>
  );
}

async function Plan() {
  const supabase = await createClient();
  const { now, today } = await requestClock();
  await ensureTodayPlan(supabase, today, now.toISOString());
  const [rows, input, settings, missed] = await Promise.all([
    loadPlanRows(supabase, today),
    loadPlannerInput(supabase, today, now.toISOString()),
    supabase.from("settings").select("daily_minutes, calendar_token").maybeSingle(),
    supabase.from("plan_items").select("id", { count: "exact", head: true }).eq("status", "missed").lt("day", today),
  ]);
  const week = buildWeekPreview(input, 6);
  const unitName = new Map(input.chapters.map((c) => [c.id, `${c.unitName} · ${c.title}`]));
  const outOfScope = [...input.chapterMeta.values()].filter((m) => !m.inScope).length;

  return (
    <div className="space-y-6">
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-500">Today · {formatDate(today)}</h2>
          <RebuildPlan />
        </div>
        <PlanList items={rows} />
        <p className="mt-2 text-xs text-zinc-500">
          {settings.data?.daily_minutes ?? 180} min a day (change in <Link href="/settings" className="underline">Settings</Link>).
          {(missed.count ?? 0) > 0 && ` ${missed.count} missed session${missed.count === 1 ? "" : "s"} from this week are being caught up.`}
          {outOfScope > 0 && ` ${outOfScope} chapter${outOfScope === 1 ? " is" : "s are"} outside exam scope and not planned.`}
        </p>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-zinc-500">Coming days (preview)</h2>
        <div className="space-y-2">
          {week.map((d) => (
            <div key={d.day} className="card p-3">
              <p className="text-sm font-medium">{formatDate(d.day)}</p>
              <ul className="mt-1 space-y-0.5 text-xs text-zinc-500">
                {d.items.length === 0 && <li>Nothing to plan.</li>}
                {d.items.map((it, i) => (
                  <li key={i}>{it.minutes} min · {it.chapterId ? unitName.get(it.chapterId) : KIND_LABEL[it.kind]} · {KIND_LABEL[it.kind]}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {settings.data?.calendar_token && (
        <section className="card space-y-2">
          <p className="text-sm font-medium">Google Calendar</p>
          <p className="text-xs text-zinc-500">
            In Google Calendar on a laptop: Other calendars → + → <b>From URL</b>, paste this link. Exams, CATs and your daily plan appear
            and refresh automatically (Google updates subscribed calendars every few hours). Keep the link private.
          </p>
          <CopyField path={`/api/calendar/${settings.data.calendar_token}.ics`} />
        </section>
      )}
    </div>
  );
}
