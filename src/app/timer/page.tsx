import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, Skeleton } from "@/components/PageHeader";
import { Timer } from "@/components/Timer";

export const metadata = { title: "Focus timer" };

export default function TimerPage() {
  return (
    <>
      <PageHeader title="Focus session" subtitle="Study minutes are logged to the unit and chapter you pick." />
      <Suspense fallback={<Skeleton lines={3} />}>
        <TimerLoader />
      </Suspense>
    </>
  );
}

async function TimerLoader() {
  const supabase = await createClient();
  const [{ data: units }, { data: chapters }, { data: settings }] = await Promise.all([
    supabase.from("units").select("id, name, colour").is("archived_at", null).order("position"),
    supabase.from("chapters").select("id, title, unit_id").is("archived_at", null).order("position"),
    supabase.from("settings").select("pomodoro_focus_min, pomodoro_break_min").maybeSingle(),
  ]);
  return (
    <Timer
      units={units ?? []}
      chapters={chapters ?? []}
      custom={{ focus: settings?.pomodoro_focus_min ?? 25, rest: settings?.pomodoro_break_min ?? 5 }}
    />
  );
}
