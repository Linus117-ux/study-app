import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { localDate } from "./dates";
import { addDays } from "./planner";

type DB = SupabaseClient<Database>;

export type Activity = {
  days: Set<string>; // local dates with any study activity
  minutesByDay: Map<string, number>;
  minutesByUnitDay: { unitId: string | null; day: string; minutes: number }[];
  lastTouchByUnit: Map<string, string>; // unit id -> last local date with activity
  attempts: { unitId: string; day: string; correct: boolean }[];
  reviewsByDay: Map<string, number>;
};

/** Study activity over the last `days` days, bucketed by the user's local date. */
export async function loadActivity(supabase: DB, timeZone: string, today: string, days = 90): Promise<Activity> {
  const since = new Date(Date.parse(addDays(today, -days) + "T00:00:00Z") - 86_400_000).toISOString();
  const [sessions, reviews, attempts] = await Promise.all([
    supabase.from("study_sessions").select("unit_id, focus_minutes, started_at").gte("started_at", since),
    supabase.from("review_logs").select("reviewed_at, flashcards!inner(chapters!inner(unit_id))").gte("reviewed_at", since),
    supabase.from("question_attempts").select("correct, created_at, questions!inner(chapters!inner(unit_id))").gte("created_at", since),
  ]);
  const a: Activity = {
    days: new Set(),
    minutesByDay: new Map(),
    minutesByUnitDay: [],
    lastTouchByUnit: new Map(),
    attempts: [],
    reviewsByDay: new Map(),
  };
  const touch = (unitId: string | null, day: string) => {
    a.days.add(day);
    if (unitId && (a.lastTouchByUnit.get(unitId) ?? "") < day) a.lastTouchByUnit.set(unitId, day);
  };
  for (const s of sessions.data ?? []) {
    const day = localDate(new Date(s.started_at), timeZone);
    if (s.focus_minutes > 0) touch(s.unit_id, day);
    a.minutesByDay.set(day, (a.minutesByDay.get(day) ?? 0) + s.focus_minutes);
    a.minutesByUnitDay.push({ unitId: s.unit_id, day, minutes: s.focus_minutes });
  }
  for (const r of reviews.data ?? []) {
    const day = localDate(new Date(r.reviewed_at), timeZone);
    touch(r.flashcards.chapters.unit_id, day);
    a.reviewsByDay.set(day, (a.reviewsByDay.get(day) ?? 0) + 1);
  }
  for (const t of attempts.data ?? []) {
    const day = localDate(new Date(t.created_at), timeZone);
    touch(t.questions.chapters.unit_id, day);
    a.attempts.push({ unitId: t.questions.chapters.unit_id, day, correct: t.correct });
  }
  return a;
}

export function sumMinutes(a: Activity, from: string, to: string, unitId?: string): number {
  return a.minutesByUnitDay
    .filter((m) => m.day >= from && m.day <= to && (unitId === undefined || m.unitId === unitId))
    .reduce((s, m) => s + m.minutes, 0);
}

export function accuracy(a: Activity, from: string, to: string, unitId?: string): number | null {
  const xs = a.attempts.filter((t) => t.day >= from && t.day <= to && (unitId === undefined || t.unitId === unitId));
  return xs.length ? xs.filter((t) => t.correct).length / xs.length : null;
}

/** Colour for a 0..1 mastery value (red → amber → green). */
export function masteryColour(m: number | null): string {
  if (m === null) return "#a1a1aa";
  if (m >= 0.85) return "#16a34a";
  if (m >= 0.6) return "#65a30d";
  if (m >= 0.35) return "#ca8a04";
  if (m > 0) return "#ea580c";
  return "#dc2626";
}

export const pct = (m: number) => `${Math.round(m * 100)}%`;
