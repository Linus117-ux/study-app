import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { daysUntil, localDate } from "@/lib/dates";
import { channelBudget, type ChannelKind } from "./budget";

/** Everything needed to decide what channel time is allowed right now. */
export async function loadChannelBudget(supabase: SupabaseClient<Database>, clock: { now: Date; today: string; timeZone: string }) {
  const since = new Date(clock.now.getTime() - 36 * 3_600_000).toISOString();
  const [settings, study, channel, units, cats] = await Promise.all([
    supabase.from("settings").select("creator_unlock_minutes, channel_daily_min, research_cap_min, exam_week_channel_min, edit_days, youtube_channel_id").maybeSingle(),
    supabase.from("study_sessions").select("focus_minutes, started_at").gte("started_at", since),
    supabase.from("channel_sessions").select("kind, minutes, started_at").gte("started_at", since),
    supabase.from("units").select("exam_date").is("archived_at", null).gte("exam_date", clock.today),
    supabase.from("unit_cats").select("date").gte("date", clock.today),
  ]);
  const isToday = (iso: string) => localDate(new Date(iso), clock.timeZone) === clock.today;
  const studyMinutesToday = (study.data ?? []).filter((s) => isToday(s.started_at)).reduce((s, x) => s + x.focus_minutes, 0);
  const sessionsToday = (channel.data ?? []).filter((s) => isToday(s.started_at)).map((s) => ({ kind: s.kind as ChannelKind, minutes: s.minutes }));
  const dates = [...(units.data ?? []).map((u) => u.exam_date!), ...(cats.data ?? []).map((c) => c.date)].sort();
  const s = settings.data;
  const budget = channelBudget({
    studyMinutesToday,
    unlockMinutes: s?.creator_unlock_minutes ?? 120,
    dailyMinutes: s?.channel_daily_min ?? 60,
    researchCap: s?.research_cap_min ?? 25,
    examWeekMinutes: s?.exam_week_channel_min ?? 15,
    daysToNextAssessment: dates[0] ? daysUntil(dates[0], clock.today) : null,
    sessionsToday,
  });
  const isoDow = ((clock.now.getUTCDay() + 6) % 7) + 1;
  return { budget, studyMinutesToday, settings: s, isEditDay: (s?.edit_days ?? []).includes(isoDow), nextAssessment: dates[0] ?? null };
}
