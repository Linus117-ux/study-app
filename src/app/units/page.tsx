import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { countdownLabel, daysUntil } from "@/lib/dates";
import { requestClock } from "@/lib/request";
import { OrderedList } from "@/components/OrderedList";
import { PageHeader, Skeleton } from "@/components/PageHeader";

export const metadata = { title: "Units" };

export default function UnitsPage() {
  return (
    <>
      <PageHeader title="Units" subtitle="Tap a unit for chapters, files and exam dates." />
      <Suspense fallback={<Skeleton lines={8} />}>
        <Units />
      </Suspense>
    </>
  );
}

async function Units() {
  const supabase = await createClient();
  const { today } = await requestClock();
  const [{ data: units }, { data: chapters }] = await Promise.all([
    supabase.from("units").select("id, name, code, colour, exam_date, archived_at").order("position"),
    supabase.from("chapters").select("unit_id, status").is("archived_at", null),
  ]);

  const meta: Record<string, string> = {};
  for (const u of units ?? []) {
    const chs = (chapters ?? []).filter((c) => c.unit_id === u.id);
    const mastered = chs.filter((c) => c.status === "mastered").length;
    const parts = [u.code, chs.length ? `${mastered}/${chs.length} chapters mastered` : "No chapters yet"];
    if (u.exam_date) {
      const d = daysUntil(u.exam_date, today);
      if (d >= 0) parts.push(`Exam ${countdownLabel(d).toLowerCase()}`);
    }
    meta[u.id] = parts.filter(Boolean).join(" · ");
  }

  return (
    <OrderedList
      table="units"
      noun="unit"
      hrefBase="/units/"
      meta={meta}
      items={(units ?? []).map((u) => ({ id: u.id, label: u.name, archived: !!u.archived_at, colour: u.colour }))}
    />
  );
}
