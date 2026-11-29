import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { daysUntil } from "./dates";
import { addDays, buildDayPlan, type PlannerChapter, type PlannerInput } from "./planner";

type DB = SupabaseClient<Database>;

/** Everything the planner needs, read with the signed-in user's permissions. */
export async function loadPlannerInput(supabase: DB, today: string, nowIso: string): Promise<PlannerInput & { chapterMeta: Map<string, { inScope: boolean }> }> {
  const [settings, progress, units, cats, missed, dueCards, dueMistakes] = await Promise.all([
    supabase.from("settings").select("daily_minutes, pomodoro_focus_min").maybeSingle(),
    supabase.from("chapter_progress").select("chapter_id, mastery"),
    supabase
      .from("units")
      .select("id, name, credit_weight, exam_date, chapters(id, title, in_scope, archived_at)")
      .is("archived_at", null),
    supabase.from("unit_cats").select("unit_id, title, date").gte("date", today).order("date"),
    supabase
      .from("plan_items")
      .select("chapter_id, minutes, done_minutes")
      .eq("status", "missed")
      .gte("day", addDays(today, -7)),
    supabase
      .from("flashcards")
      .select("id, chapters!inner(archived_at, units!inner(archived_at))", { count: "exact", head: true })
      .is("archived_at", null)
      .is("chapters.archived_at", null)
      .is("chapters.units.archived_at", null)
      .lte("due", nowIso),
    supabase.from("mistakes").select("id", { count: "exact", head: true }).is("resolved_at", null).lte("due_at", nowIso),
  ]);

  const mastery = new Map((progress.data ?? []).map((p) => [p.chapter_id!, Number(p.mastery ?? 0)]));
  const missedBy = new Map<string, number>();
  for (const m of missed.data ?? []) {
    if (m.chapter_id) missedBy.set(m.chapter_id, (missedBy.get(m.chapter_id) ?? 0) + Math.max(0, m.minutes - m.done_minutes));
  }

  const chapters: PlannerChapter[] = [];
  const chapterMeta = new Map<string, { inScope: boolean }>();
  for (const u of units.data ?? []) {
    const events = [
      ...(cats.data ?? []).filter((c) => c.unit_id === u.id).map((c) => ({ label: c.title, date: c.date })),
      ...(u.exam_date && daysUntil(u.exam_date, today) >= 0 ? [{ label: "Exam", date: u.exam_date }] : []),
    ].sort((a, b) => a.date.localeCompare(b.date));
    for (const c of u.chapters ?? []) {
      if (c.archived_at) continue;
      chapterMeta.set(c.id, { inScope: c.in_scope });
      if (!c.in_scope) continue;
      chapters.push({
        id: c.id,
        title: c.title,
        unitId: u.id,
        unitName: u.name,
        creditWeight: Number(u.credit_weight),
        mastery: mastery.get(c.id) ?? 0,
        nextAssessment: events[0] ?? null,
        missedMinutes: missedBy.get(c.id) ?? 0,
      });
    }
  }

  const daily = settings.data?.daily_minutes ?? 180;
  return {
    today,
    dailyMinutes: daily,
    slotMinutes: daily >= 120 ? 50 : 25,
    chapters,
    dueCards: dueCards.count ?? 0,
    dueMistakes: dueMistakes.count ?? 0,
    chapterMeta,
  };
}

/**
 * Make sure today's plan exists. The first call of the day marks unfinished
 * items from earlier days as missed (they feed catch-up), snapshots mastery,
 * and writes today's items. `rebuild` replaces today's untouched items.
 */
export async function ensureTodayPlan(supabase: DB, today: string, nowIso: string, rebuild = false) {
  if (!rebuild) {
    const { data: created } = await supabase.from("plan_days").upsert({ day: today }, { onConflict: "user_id,day", ignoreDuplicates: true }).select();
    if (!created?.length) return; // already planned today
  }

  await supabase.from("plan_items").update({ status: "missed" }).lt("day", today).eq("status", "todo");

  let alreadyDone = 0;
  if (rebuild) {
    await supabase.from("plan_items").delete().eq("day", today).eq("status", "todo").eq("done_minutes", 0);
    const { data: kept } = await supabase.from("plan_items").select("done_minutes, minutes, status").eq("day", today);
    alreadyDone = (kept ?? []).reduce((s, k) => s + Math.max(k.done_minutes, k.status === "done" ? k.minutes : 0), 0);
  }

  const input = await loadPlannerInput(supabase, today, nowIso);
  const items = buildDayPlan({ ...input, dailyMinutes: Math.max(0, input.dailyMinutes - alreadyDone) });
  if (items.length) {
    await supabase.from("plan_items").insert(
      items.map((it, i) => ({
        day: today,
        unit_id: it.unitId,
        chapter_id: it.chapterId,
        kind: it.kind,
        minutes: it.minutes,
        reason: it.reason,
        position: 100 + i,
      })),
    );
  }

  const { data: progress } = await supabase.from("chapter_progress").select("chapter_id, mastery");
  if (progress?.length) {
    await supabase
      .from("mastery_snapshots")
      .upsert(progress.map((p) => ({ chapter_id: p.chapter_id!, day: today, mastery: Number(p.mastery ?? 0) })), { onConflict: "chapter_id,day" });
  }
}
