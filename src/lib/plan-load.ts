import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import type { PlanRow } from "@/components/PlanList";
import type { PlanKind } from "./planner";

/** Plan items for a day, with unit/chapter names for display. */
export async function loadPlanRows(supabase: SupabaseClient<Database>, day: string): Promise<PlanRow[]> {
  const { data } = await supabase
    .from("plan_items")
    .select("id, kind, minutes, done_minutes, status, reason, unit_id, chapter_id, units(name, colour), chapters(title)")
    .eq("day", day)
    .order("position");
  return (data ?? []).map((p) => ({
    id: p.id,
    kind: p.kind as PlanKind,
    minutes: p.minutes,
    done_minutes: p.done_minutes,
    status: p.status,
    reason: p.reason,
    unit_id: p.unit_id,
    chapter_id: p.chapter_id,
    unitName: p.units?.name,
    unitColour: p.units?.colour,
    chapterTitle: p.chapters?.title,
  }));
}
