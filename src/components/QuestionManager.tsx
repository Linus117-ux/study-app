"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Question } from "@/lib/types";
import { MathText } from "./MathText";
import { ArchiveIcon, EditIcon } from "./icons";

type Draft = { question: string; solution: string; marks: string; source: string };
const empty: Draft = { question: "", solution: "", marks: "", source: "" };

export function QuestionManager({ chapterId, unitId, questions }: { chapterId: string; unitId: string; questions: (Question & { openMistake: boolean })[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(empty);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  const run = (fn: () => PromiseLike<{ error: { message: string } | null }>, after?: () => void) =>
    start(async () => {
      setError(null);
      const { error } = await fn();
      if (error) return setError(error.message);
      after?.();
      router.refresh();
    });

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.question.trim()) return;
    const row = {
      question: draft.question.trim(),
      solution: draft.solution.trim(),
      marks: draft.marks ? Number(draft.marks) : null,
      source: draft.source.trim() || null,
    };
    run(
      () =>
        editing === "new"
          ? supabase.from("questions").insert({ ...row, chapter_id: chapterId })
          : supabase.from("questions").update(row).eq("id", editing!),
      () => { setEditing(null); setDraft(empty); },
    );
  }

  const form = (
    <form onSubmit={save} className="card space-y-3">
      <div>
        <label className="label" htmlFor="q-question">Question</label>
        <textarea id="q-question" className="input min-h-24" value={draft.question} onChange={(e) => setDraft({ ...draft, question: e.target.value })} required autoFocus />
      </div>
      <div>
        <label className="label" htmlFor="q-solution">Worked solution</label>
        <textarea id="q-solution" className="input min-h-32" value={draft.solution} onChange={(e) => setDraft({ ...draft, solution: e.target.value })}
          placeholder={"Step 1: …\nStep 2: …"} />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="label" htmlFor="q-marks">Marks</label>
          <input id="q-marks" className="input" type="number" min={0} step={0.5} inputMode="decimal" value={draft.marks} onChange={(e) => setDraft({ ...draft, marks: e.target.value })} />
        </div>
        <div className="col-span-2">
          <label className="label" htmlFor="q-source">Source</label>
          <input id="q-source" className="input" placeholder="e.g. Past paper 2024 Q3" value={draft.source} onChange={(e) => setDraft({ ...draft, source: e.target.value })} />
        </div>
      </div>
      <p className="text-xs text-zinc-500">Maths: $x^2$ inline, {"$$\\frac{a}{b}$$"} on its own line. Write \$ for a dollar sign.</p>
      {(draft.question.includes("$") || draft.solution.includes("$")) && (
        <div className="rounded-xl bg-zinc-50 p-3 text-sm dark:bg-zinc-950">
          <MathText text={draft.question} />
          <hr className="my-2 border-zinc-200 dark:border-zinc-800" />
          <MathText text={draft.solution} />
        </div>
      )}
      <div className="flex gap-2">
        <button className="btn-primary flex-1" disabled={pending}>Save</button>
        <button type="button" className="btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </form>
  );

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Link href={`/practice?chapter=${chapterId}`} className={`btn-primary flex-1 ${questions.length ? "" : "pointer-events-none opacity-50"}`} aria-disabled={!questions.length}>
          Practise {questions.length} question{questions.length === 1 ? "" : "s"}
        </Link>
        <button className="btn-secondary" onClick={() => { setEditing("new"); setDraft(empty); }}>New question</button>
      </div>
      <Link href={`/import?chapter=${chapterId}&unit=${unitId}`} className="block text-center text-sm text-indigo-600 dark:text-indigo-400">Import flashcards &amp; questions from an AI chat →</Link>
      {editing === "new" && form}
      <ul className="space-y-2">
        {questions.length === 0 && editing !== "new" && <li className="card text-center text-sm text-zinc-500">No questions yet.</li>}
        {questions.map((q) =>
          editing === q.id ? (
            <li key={q.id}>{form}</li>
          ) : (
            <li key={q.id} className="card p-3">
              <div className="flex gap-2">
                <button className="min-w-0 flex-1 text-left text-sm" onClick={() => setOpen(open === q.id ? null : q.id)} aria-expanded={open === q.id}>
                  <MathText text={q.question} />
                  <span className="mt-1 flex flex-wrap gap-1.5 text-xs text-zinc-500">
                    {q.type !== "open" && <span className="chip bg-zinc-100 dark:bg-zinc-800">{q.type === "mcq" ? "MCQ" : q.type}</span>}
                    {q.difficulty && <span className="chip bg-zinc-100 capitalize dark:bg-zinc-800">{q.difficulty}</span>}
                    {q.marks != null && <span>{q.marks} marks</span>}
                    {q.source && <span>· {q.source}</span>}
                    {q.openMistake && <span className="chip bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300">In mistake log</span>}
                  </span>
                </button>
                <div className="flex shrink-0 flex-col">
                  <button className="btn-icon" aria-label="Edit question"
                    onClick={() => { setEditing(q.id); setDraft({ question: q.question, solution: q.solution, marks: q.marks?.toString() ?? "", source: q.source ?? "" }); }}>
                    <EditIcon />
                  </button>
                  <button className="btn-icon" aria-label="Archive question" disabled={pending}
                    onClick={() => run(() => supabase.from("questions").update({ archived_at: new Date().toISOString() }).eq("id", q.id))}>
                    <ArchiveIcon />
                  </button>
                </div>
              </div>
              {open === q.id && (
                <div className="mt-3 border-t border-zinc-100 pt-3 text-sm dark:border-zinc-800">
                  {q.type === "mcq" && Array.isArray(q.options) && (
                    <ul className="mb-2 space-y-0.5">
                      {(q.options as string[]).map((o, j) => <li key={j} className={o === q.answer ? "font-semibold text-emerald-700 dark:text-emerald-400" : ""}>{String.fromCharCode(65 + j)}. <MathText text={o} inline />{o === q.answer ? " ✓" : ""}</li>)}
                    </ul>
                  )}
                  <p className="label">Solution</p>
                  {q.solution ? <MathText text={q.solution} /> : <p className="text-zinc-500">No solution yet.</p>}
                </div>
              )}
            </li>
          ),
        )}
      </ul>
    </div>
  );
}
