"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { MathText } from "../MathText";

type Formula = { id: string; title: string; latex: string; note: string | null; chapter_id: string | null };
const EMPTY = { title: "", latex: "", note: "", chapter_id: "" };

/** Per-unit formula sheet, grouped by chapter, printable. */
export function FormulaSheet({ unitId, chapters, formulas }: { unitId: string; chapters: { id: string; title: string }[]; formulas: Formula[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [d, setD] = useState(EMPTY);
  const [editing, setEditing] = useState<string | null>(null);
  const supabase = createClient();
  const groups = [...chapters.map((c) => ({ id: c.id, title: c.title })), { id: "", title: "General" }]
    .map((g) => ({ ...g, items: formulas.filter((f) => (f.chapter_id ?? "") === g.id) }))
    .filter((g) => g.items.length);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const row = { title: d.title.trim(), latex: d.latex.trim(), note: d.note.trim() || null, chapter_id: d.chapter_id || null };
      if (editing) await supabase.from("formulas").update(row).eq("id", editing);
      else await supabase.from("formulas").insert({ ...row, unit_id: unitId, position: formulas.length });
      setD({ ...EMPTY, chapter_id: d.chapter_id });
      setEditing(null);
      router.refresh();
    });
  };

  const deleteFormula = (id: string) =>
    start(async () => {
      await supabase.from("formulas").delete().eq("id", id);
      router.refresh();
    });

  return (
    <div className="space-y-4">
      <form onSubmit={save} className="card space-y-2 print:hidden">
        <div className="grid grid-cols-2 gap-2">
          <input className="input" placeholder="Name (e.g. Bayes' theorem)" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} required aria-label="Formula name" />
          <select className="input" value={d.chapter_id} onChange={(e) => setD({ ...d, chapter_id: e.target.value })} aria-label="Chapter">
            <option value="">General</option>
            {chapters.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </div>
        <input className="input font-mono" placeholder="LaTeX, e.g. P(A|B)=\frac{P(B|A)P(A)}{P(B)}" value={d.latex} onChange={(e) => setD({ ...d, latex: e.target.value })} required aria-label="LaTeX" />
        <input className="input" placeholder="When to use it (optional)" value={d.note} onChange={(e) => setD({ ...d, note: e.target.value })} aria-label="Note" />
        {d.latex && <MathText text={`$$${d.latex}$$`} className="rounded-lg bg-zinc-50 p-2 dark:bg-zinc-950" />}
        <div className="flex gap-2">
          <button className="btn-primary flex-1" disabled={pending}>{editing ? "Update" : "Add formula"}</button>
          {editing && <button type="button" className="btn-ghost" onClick={() => { setEditing(null); setD(EMPTY); }}>Cancel</button>}
          <button type="button" className="btn-secondary" onClick={() => window.print()}>Print</button>
        </div>
      </form>
      {groups.length === 0 && <p className="card text-center text-sm text-zinc-500">No formulas yet.</p>}
      {groups.map((g) => (
        <section key={g.id || "general"} className="break-inside-avoid">
          <h3 className="mb-2 text-sm font-semibold text-zinc-500">{g.title}</h3>
          <ul className="card divide-y divide-zinc-100 p-0 dark:divide-zinc-800">
            {g.items.map((f) => (
              <li key={f.id} className="flex items-start gap-2 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{f.title}</p>
                  <MathText text={`$$${f.latex}$$`} />
                  {f.note && <p className="text-xs text-zinc-500">{f.note}</p>}
                </div>
                <div className="flex shrink-0 flex-col print:hidden">
                  <button className="btn-icon text-xs" onClick={() => { setEditing(f.id); setD({ title: f.title, latex: f.latex, note: f.note ?? "", chapter_id: f.chapter_id ?? "" }); }}>Edit</button>
                  <button className="btn-icon text-xs text-red-600" disabled={pending} onClick={() => deleteFormula(f.id)}>Del</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
