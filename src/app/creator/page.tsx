import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { requestClock } from "@/lib/request";
import { loadChannelBudget } from "@/lib/creator/state";
import { addDays, streak, weekStart } from "@/lib/planner";
import { localDate } from "@/lib/dates";
import { PageHeader, Skeleton } from "@/components/PageHeader";
import { ChannelTimer } from "@/components/creator/ChannelTimer";
import { SawSomething } from "@/components/creator/SawSomething";
import { CLIP_STATUSES } from "@/lib/creator/util";

export const metadata = { title: "Channel" };

export default function CreatorPage() {
  return (
    <>
      <PageHeader title="Channel" back="/" subtitle="Clipping work, after the study goal." />
      <Suspense fallback={<Skeleton lines={5} />}>
        <Dashboard />
      </Suspense>
    </>
  );
}

async function Dashboard() {
  const supabase = await createClient();
  const clock = await requestClock();
  const [{ budget, studyMinutesToday, isEditDay }, inbox, news, clips, sessions] = await Promise.all([
    loadChannelBudget(supabase, clock),
    supabase.from("creator_sources").select("id", { count: "exact", head: true }).eq("status", "inbox"),
    supabase.from("creator_sources").select("id", { count: "exact", head: true }).eq("status", "inbox").eq("is_news", true),
    supabase.from("clips").select("id, title, status, scheduled_at, posted_at"),
    supabase.from("channel_sessions").select("minutes, started_at").gte("started_at", new Date(Date.parse(addDays(clock.today, -8))).toISOString()),
  ]);
  const byStatus = Object.fromEntries(CLIP_STATUSES.map((s) => [s, (clips.data ?? []).filter((c) => c.status === s).length]));
  const postedDays = new Set((clips.data ?? []).filter((c) => c.posted_at).map((c) => localDate(new Date(c.posted_at!), clock.timeZone)));
  const uploadStreak = streak(postedDays, clock.today);
  const next = (clips.data ?? []).filter((c) => c.scheduled_at && c.status !== "posted" && c.scheduled_at >= clock.now.toISOString()).sort((a, b) => a.scheduled_at!.localeCompare(b.scheduled_at!))[0];
  const ws = weekStart(clock.today);
  const weekMin = (sessions.data ?? []).filter((s) => localDate(new Date(s.started_at), clock.timeZone) >= ws).reduce((s, x) => s + x.minutes, 0);

  return (
    <div className="space-y-5">
      <section className="grid grid-cols-3 gap-2 text-center">
        <div className="card px-1 py-3"><p className="text-2xl font-bold">{studyMinutesToday}</p><p className="text-[11px] text-zinc-500">study min today</p></div>
        <div className="card px-1 py-3"><p className="text-2xl font-bold">{(weekMin / 60).toFixed(1)}</p><p className="text-[11px] text-zinc-500">channel h this week</p></div>
        <div className="card px-1 py-3"><p className="text-2xl font-bold">{uploadStreak}</p><p className="text-[11px] text-zinc-500">upload streak</p></div>
      </section>

      <ChannelTimer budget={budget} />
      {(news.count ?? 0) > 0 && budget.priorityNewsAvailable && (
        <p className="rounded-xl bg-fuchsia-50 p-3 text-sm text-fuchsia-900 dark:bg-fuchsia-500/10 dark:text-fuchsia-200">
          {news.count} same-day news item{news.count === 1 ? "" : "s"} in the inbox — you can use the 30-minute priority window now, even before the study goal.
        </p>
      )}
      {isEditDay && <p className="rounded-xl bg-indigo-50 p-3 text-sm dark:bg-indigo-500/10">Today is a batch editing day: edit everything in “Clipped”.</p>}
      <SawSomething />

      <section className="grid grid-cols-2 gap-2">
        <Link href="/creator/inbox" className="card p-3"><p className="font-medium">Source inbox</p><p className="text-xs text-zinc-500">{inbox.count ?? 0} saved links</p></Link>
        <Link href="/creator/pipeline" className="card p-3"><p className="font-medium">Pipeline</p><p className="text-xs text-zinc-500">{CLIP_STATUSES.map((s) => byStatus[s]).join(" → ")}</p></Link>
        <Link href="/creator/schedule" className="card p-3"><p className="font-medium">Schedule</p><p className="truncate text-xs text-zinc-500">{next ? `Next: ${next.title}` : "Nothing scheduled"}</p></Link>
        <Link href="/creator/templates" className="card p-3"><p className="font-medium">Templates</p><p className="text-xs text-zinc-500">Titles, captions, hashtags</p></Link>
        <Link href="/creator/stats" className="card col-span-2 p-3"><p className="font-medium">Channel stats</p><p className="text-xs text-zinc-500">YouTube views, subscribers, top clips by type</p></Link>
      </section>
      <p className="text-xs text-zinc-500">
        Clipping other creators&apos; streams or Rockstar trailers risks copyright claims. Add commentary or edits, credit the source, and ask permission — track it on each source.
      </p>
    </div>
  );
}
