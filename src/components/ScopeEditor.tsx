"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";

/** Tick the chapters in the next CAT or final; the planner only targets ticked chapters. */
export function ScopeEditor({ chapters }: { chapters: { id: string; title: string; in_scope: boolean }[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const supabase = createClient();
  // Local copy so ticks show instantly; the server is updated in the background.
  const [scope, setScope] = useState(() => new Map(chapters.map((c) => [c.id, c.in_scope])));
  const inScope = chapters.filter((c) => scope.get(c.id) ?? c.in_scope).length;

  const set = (ids: string[], value: boolean) => {
    setScope((prev) => new Map([...prev, ...ids.map((id) => [id, value] as [string, boolean])]));
    start(async () => {
      await supabase.from("chapters").update({ in_scope: value }).in("id", ids);
      router.refresh();
    });
  };

  if (chapters.length === 0) return null;
  return (
    <div className="card">
      <button className="flex w-full items-center justify-between text-left" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span>
          <span className="block text-sm font-medium">Exam scope</span>
          <span className="block text-xs text-zinc-500">{inScope} of {chapters.length} chapters in the next CAT / final</span>
        </span>
        <span className="text-sm text-indigo-600 dark:text-indigo-400">{open ? "Done" : "Edit"}</span>
      </button>
      {open && (
        <div className="mt-3 space-y-1">
          <div className="mb-2 flex gap-2">
            <button className="btn-ghost min-h-8 text-xs" disabled={pending} onClick={() => set(chapters.map((c) => c.id), true)}>All</button>
            <button className="btn-ghost min-h-8 text-xs" disabled={pending} onClick={() => set(chapters.map((c) => c.id), false)}>None</button>
          </div>
          {chapters.map((c) => (
            <label key={c.id} className="flex min-h-10 cursor-pointer items-center gap-3 text-sm">
              <input type="checkbox" className="h-5 w-5 accent-indigo-600" checked={scope.get(c.id) ?? c.in_scope} onChange={(e) => set([c.id], e.target.checked)} />
              {c.title}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
