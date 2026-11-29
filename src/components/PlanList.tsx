"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { KIND_LABEL, type PlanKind } from "@/lib/planner";

export type PlanRow = {
  id: string;
  kind: PlanKind;
  minutes: number;
  done_minutes: number;
  status: string;
  reason: string | null;
  unit_id: string | null;
  chapter_id: string | null;
  unitName?: string;
  unitColour?: string;
  chapterTitle?: string;
};

function startHref(p: PlanRow) {
  if (p.kind === "review") return "/review";
  if (p.kind === "mistakes") return "/mistakes";
  const q = new URLSearchParams({ plan: p.id, minutes: String(Math.min(p.minutes, 50)) });
  if (p.unit_id) q.set("unit", p.unit_id);
  if (p.chapter_id) q.set("chapter", p.chapter_id);
  return `/timer?${q}`;
}

export function PlanList({ items, compact = false }: { items: PlanRow[]; compact?: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const setStatus = (id: string, status: string) =>
    start(async () => {
      await createClient().from("plan_items").update({ status }).eq("id", id);
      router.refresh();
    });

  if (items.length === 0) {
    return <p className="card text-center text-sm text-zinc-500">Nothing planned. Add exam dates and chapters, then rebuild the plan.</p>;
  }

  return (
    <ul className="card divide-y divide-zinc-100 p-0 dark:divide-zinc-800">
      {items.map((p) => {
        const done = p.status === "done";
        const skipped = p.status === "skipped";
        return (
          <li key={p.id} className={`flex items-center gap-3 px-3 py-2.5 ${done || skipped ? "opacity-55" : ""}`}>
            <button
              aria-label={done ? "Mark not done" : "Mark done"}
              disabled={pending}
              onClick={() => setStatus(p.id, done ? "todo" : "done")}
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-xs ${
                done ? "border-emerald-500 bg-emerald-500 text-white" : "border-zinc-300 dark:border-zinc-600"
              }`}
            >
              {done ? "✓" : ""}
            </button>
            <div className="min-w-0 flex-1">
              <p className={`truncate text-sm font-medium ${skipped ? "line-through" : ""}`}>
                {p.unitColour && <span className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle" style={{ background: p.unitColour }} />}
                {p.chapterTitle ? `${p.unitName} · ${p.chapterTitle}` : KIND_LABEL[p.kind]}
              </p>
              <p className="truncate text-xs text-zinc-500">
                {p.chapterTitle ? `${KIND_LABEL[p.kind]} · ` : ""}
                {p.done_minutes > 0 && !done ? `${p.done_minutes}/` : ""}
                {p.minutes} min{p.reason && !compact ? ` · ${p.reason}` : ""}
              </p>
            </div>
            {!done && !skipped && (
              <>
                {!compact && (
                  <button className="btn-icon text-xs" disabled={pending} onClick={() => setStatus(p.id, "skipped")} aria-label="Skip">
                    Skip
                  </button>
                )}
                <Link href={startHref(p)} className="btn-primary min-h-9 shrink-0 px-3 text-xs">Start</Link>
              </>
            )}
            {skipped && (
              <button className="btn-icon text-xs" onClick={() => setStatus(p.id, "todo")} aria-label="Undo skip">Undo</button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
