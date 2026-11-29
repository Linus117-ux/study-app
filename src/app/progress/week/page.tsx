import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { formatDate, localDate } from "@/lib/dates";
import { requestClock } from "@/lib/request";
import { loadPlannerInput } from "@/lib/plan-server";
import { addDays, chapterWeight, weekStart } from "@/lib/planner";
import { accuracy, loadActivity, masteryColour, pct, sumMinutes } from "@/lib/stats";
import { PageHeader, Skeleton } from "@/components/PageHeader";

export const metadata = { title: "Weekly report" };

export default function WeekPage({ searchParams }: PageProps<"/progress/week">) {
  return (
    <>
      <PageHeader title="Weekly report" back="/progress" />
      <Suspense fallback={<Skeleton lines={6} />}>
        <Report searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Report({ searchParams }: Pick<PageProps<"/progress/week">, "searchParams">) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { now, timeZone, today } = await requestClock();
  const requested = typeof sp.w === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.w) ? weekStart(sp.w) : weekStart(today);
  const from = requested;
  const to = addDays(from, 6);
  const isCurrent = from === weekStart(today);

  const [activity, units, settings, snapsStart, snapsEnd, progress, chapters, plannerInput, channel, posted] = await Promise.all([
    loadActivity(supabase, timeZone, today, Math.max(14, Math.round((Date.parse(today) - Date.parse(from)) / 86_400_000) + 8)),
    supabase.from("units").select("id, name, colour").is("archived_at", null).order("position"),
    supabase.from("settings").select("weekly_goal_hours, weekly_goal_chapters").maybeSingle(),
    supabase.from("mastery_snapshots").select("chapter_id, mastery, day").lte("day", from).gte("day", addDays(from, -7)).order("day"),
    supabase.from("mastery_snapshots").select("chapter_id, mastery, day").lte("day", to).gte("day", from).order("day"),
    supabase.from("chapter_progress").select("chapter_id, mastery"),
    supabase.from("chapters").select("id, title, in_scope, archived_at, units(name)"),
    loadPlannerInput(supabase, today, now.toISOString()),
    supabase.from("channel_sessions").select("minutes, started_at").gte("started_at", new Date(Date.parse(from) - 86_400_000).toISOString()).lte("started_at", new Date(Date.parse(to) + 2 * 86_400_000).toISOString()),
    supabase.from("clips").select("posted_at").not("posted_at", "is", null).gte("posted_at", new Date(Date.parse(from) - 86_400_000).toISOString()),
  ]);
  const inWeek = (iso: string) => { const d = localDate(new Date(iso), timeZone); return d >= from && d <= to; };
  const channelHours = (channel.data ?? []).filter((c) => inWeek(c.started_at)).reduce((s, c) => s + c.minutes, 0) / 60;
  const clipsPosted = (posted.data ?? []).filter((c) => inWeek(c.posted_at!)).length;

  const hours = sumMinutes(activity, from, to) / 60;
  const goalH = Number(settings.data?.weekly_goal_hours ?? 20);
  const goalCh = settings.data?.weekly_goal_chapters ?? 4;
  let reviews = 0;
  for (const [d, n] of activity.reviewsByDay) if (d >= from && d <= to) reviews += n;
  const attempts = activity.attempts.filter((a) => a.day >= from && a.day <= to);
  const acc = accuracy(activity, from, to);

  const chapterName = new Map((chapters.data ?? []).map((c) => [c.id, `${c.units?.name} · ${c.title}`]));
  const startM = new Map<string, number>();
  for (const s of snapsStart.data ?? []) startM.set(s.chapter_id, Number(s.mastery));
  const endM = new Map<string, number>();
  for (const s of snapsEnd.data ?? []) {
    if (!startM.has(s.chapter_id)) startM.set(s.chapter_id, startM.get(s.chapter_id) ?? 0);
    endM.set(s.chapter_id, Number(s.mastery));
  }
  if (isCurrent) for (const p of progress.data ?? []) endM.set(p.chapter_id!, Number(p.mastery ?? 0));
  const improved = [...endM.entries()]
    .map(([id, m]) => ({ id, from: startM.get(id) ?? 0, to: m }))
    .filter((x) => x.to - x.from >= 0.05 && chapterName.has(x.id))
    .sort((a, b) => b.to - b.from - (a.to - a.from));

  const live = new Map((progress.data ?? []).map((p) => [p.chapter_id!, Number(p.mastery ?? 0)]));
  const weak = (chapters.data ?? [])
    .filter((c) => c.in_scope && !c.archived_at)
    .map((c) => ({ id: c.id, m: live.get(c.id) ?? 0 }))
    .sort((a, b) => a.m - b.m)
    .slice(0, 5);
  const focus = [...plannerInput.chapters].sort((a, b) => chapterWeight(b, today) - chapterWeight(a, today)).slice(0, 5);

  const unitHours = (units.data ?? [])
    .map((u) => ({ u, h: sumMinutes(activity, from, to, u.id) / 60 }))
    .filter((x) => x.h > 0)
    .sort((a, b) => b.h - a.h);
  const maxH = Math.max(1, ...unitHours.map((x) => x.h));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <Link href={`/progress/week?w=${addDays(from, -7)}`} className="btn-ghost text-sm">← Prev</Link>
        <p className="text-sm font-medium">{formatDate(from)} – {formatDate(to)}</p>
        {isCurrent ? <span className="w-16" /> : <Link href={`/progress/week?w=${addDays(from, 7)}`} className="btn-ghost text-sm">Next →</Link>}
      </div>

      <section className="grid grid-cols-2 gap-2">
        <Goal label="Hours studied" value={`${hours.toFixed(1)} / ${goalH}`} ok={hours >= goalH} />
        <Goal label="Chapters improved" value={`${improved.length} / ${goalCh}`} ok={improved.length >= goalCh} />
        <Goal label="Cards reviewed" value={String(reviews)} />
        <Goal label="Question accuracy" value={acc === null ? "—" : `${pct(acc)} of ${attempts.length}`} />
        <Goal label="Channel hours" value={channelHours.toFixed(1)} />
        <Goal label="Clips posted" value={String(clipsPosted)} />
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-zinc-500">Hours by unit</h2>
        <div className="card space-y-2">
          {unitHours.length === 0 && <p className="text-sm text-zinc-500">No logged study time this week.</p>}
          {unitHours.map(({ u, h }) => (
            <div key={u.id} className="flex items-center gap-2 text-sm">
              <span className="w-32 shrink-0 truncate">{u.name}</span>
              <span className="h-3 rounded-full" style={{ width: `${(h / maxH) * 60}%`, background: u.colour }} />
              <span className="text-xs tabular-nums text-zinc-500">{h.toFixed(1)} h</span>
            </div>
          ))}
        </div>
      </section>

      <Listing title="What improved" empty="No chapter gained 5+ points this week.">
        {improved.slice(0, 6).map((x) => (
          <li key={x.id} className="flex justify-between gap-2">
            <Link href={`/chapters/${x.id}`} className="truncate">{chapterName.get(x.id)}</Link>
            <span className="shrink-0 tabular-nums" style={{ color: masteryColour(x.to) }}>{pct(x.from)} → {pct(x.to)}</span>
          </li>
        ))}
      </Listing>

      <Listing title="Still weak (in exam scope)" empty="Nothing in scope yet.">
        {weak.map((x) => (
          <li key={x.id} className="flex justify-between gap-2">
            <Link href={`/chapters/${x.id}`} className="truncate">{chapterName.get(x.id)}</Link>
            <span className="shrink-0 tabular-nums" style={{ color: masteryColour(x.m) }}>{pct(x.m)}</span>
          </li>
        ))}
      </Listing>

      <Listing title="Next week's focus" empty="Add exam dates and chapters to get a focus list.">
        {focus.map((c) => (
          <li key={c.id} className="flex justify-between gap-2">
            <Link href={`/chapters/${c.id}`} className="truncate">{c.unitName} · {c.title}</Link>
            <span className="shrink-0 text-xs text-zinc-500">{c.nextAssessment ? c.nextAssessment.label : ""} · {pct(c.mastery)}</span>
          </li>
        ))}
      </Listing>
    </div>
  );
}

function Goal({ label, value, ok }: { label: string; value: string; ok?: boolean }) {
  return (
    <div className="card px-3 py-3">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className={`text-lg font-bold tabular-nums ${ok ? "text-emerald-600 dark:text-emerald-400" : ""}`}>{value}{ok ? " ✓" : ""}</p>
    </div>
  );
}

function Listing({ title, empty, children }: { title: string; empty: string; children: React.ReactNode[] }) {
  return (
    <section>
      <h2 className="mb-2 text-sm font-semibold text-zinc-500">{title}</h2>
      <ul className="card space-y-2 text-sm">{children.length ? children : <li className="text-zinc-500">{empty}</li>}</ul>
    </section>
  );
}
