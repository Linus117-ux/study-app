import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { TOOLS, toolsForUnit } from "@/lib/tools/catalog";
import type { IracFeedback } from "@/lib/ai/schemas";
import { PageHeader, Skeleton } from "@/components/PageHeader";
import { Tabs } from "@/components/Tabs";
import { FormulaSheet } from "@/components/tools/FormulaSheet";
import { CaseBriefs, IracPractice } from "@/components/tools/LawTools";
import { SpeechRecorder } from "@/components/tools/SpeechTools";
import { ToolView } from "@/components/tools/ToolView";

export default function UnitToolsPage({ params }: PageProps<"/units/[id]/tools">) {
  return (
    <Suspense fallback={<Skeleton lines={4} />}>
      <UnitTools params={params} />
    </Suspense>
  );
}

async function UnitTools({ params }: Pick<PageProps<"/units/[id]/tools">, "params">) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: unit }, { data: chapters }, { data: formulas }, { data: briefs }, { data: answers }] = await Promise.all([
    supabase.from("units").select("id, name, colour").eq("id", id).maybeSingle(),
    supabase.from("chapters").select("id, title").eq("unit_id", id).is("archived_at", null).order("position"),
    supabase.from("formulas").select("id, title, latex, note, chapter_id").eq("unit_id", id).order("position"),
    supabase.from("case_briefs").select("id, name, facts, issue, rule, holding, notes").eq("unit_id", id).order("name"),
    supabase.from("irac_answers").select("id, prompt, issue, rule, application, conclusion, feedback, created_at").eq("unit_id", id).order("created_at", { ascending: false }).limit(20),
  ]);
  if (!unit) notFound();
  const { tools, generatorKey } = toolsForUnit(unit.name);
  const ch = chapters ?? [];

  return (
    <>
      <PageHeader title={`${unit.name} tools`} back={`/units/${unit.id}`} colour={unit.colour} />
      <Tabs
        tabs={tools.map((t) => ({
          key: t,
          label: TOOLS[t].title.replace(" calculator", "").replace(" visualiser", "s").replace(" practice", ""),
          content:
            t === "formulas" ? <FormulaSheet unitId={unit.id} chapters={ch} formulas={formulas ?? []} />
            : t === "cases" ? <CaseBriefs unitId={unit.id} briefs={briefs ?? []} />
            : t === "irac" ? <IracPractice unitId={unit.id} answers={(answers ?? []).map((a) => ({ ...a, feedback: a.feedback as IracFeedback | null }))} />
            : t === "speech" ? <SpeechRecorder unitId={unit.id} />
            : <ToolView tool={t} generatorKey={generatorKey} chapters={ch} />,
        }))}
      />
    </>
  );
}
