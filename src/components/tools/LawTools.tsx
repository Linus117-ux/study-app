"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { aiPost } from "@/lib/ai/client";
import type { IracFeedback } from "@/lib/ai/schemas";

type Brief = { id: string; name: string; facts: string; issue: string; rule: string; holding: string; notes: string | null };
const EMPTY = { name: "", facts: "", issue: "", rule: "", holding: "", notes: "" };

/** Case briefs: facts, issue, rule, holding. Searchable; quiz yourself by hiding the holding. */
export function CaseBriefs({ unitId, briefs }: { unitId: string; briefs: Brief[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [draft, setDraft] = useState(EMPTY);
  const [q, setQ] = useState("");
  const [quiz, setQuiz] = useState(false);
  const [shown, setShown] = useState<Set<string>>(new Set());
  const supabase = createClient();

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const row = { ...draft, notes: draft.notes || null };
      if (editing === "new") await supabase.from("case_briefs").insert({ ...row, unit_id: unitId });
      else await supabase.from("case_briefs").update(row).eq("id", editing!);
      setEditing(null);
      setDraft(EMPTY);
      router.refresh();
    });
  };
  const list = briefs.filter((b) => [b.name, b.facts, b.issue, b.rule, b.holding].join(" ").toLowerCase().includes(q.toLowerCase()));
  const field = (k: keyof typeof EMPTY, label: string, rows = 2) => (
    <div>
      <label className="label" htmlFor={`cb-${k}`}>{label}</label>
      {k === "name" ? (
        <input id={`cb-${k}`} className="input" required value={draft[k]} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} placeholder="Carlill v Carbolic Smoke Ball Co [1893] 1 QB 256" />
      ) : (
        <textarea id={`cb-${k}`} className="input" rows={rows} value={draft[k]} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} />
      )}
    </div>
  );

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input className="input" placeholder="Search cases…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search cases" />
        <button className="btn-primary shrink-0" onClick={() => { setEditing("new"); setDraft(EMPTY); }}>New brief</button>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5 accent-indigo-600" checked={quiz} onChange={(e) => { setQuiz(e.target.checked); setShown(new Set()); }} /> Quiz mode (hide rule and holding)</label>
      {editing && (
        <form onSubmit={save} className="card space-y-2">
          {field("name", "Case name and citation")}
          {field("facts", "Facts", 3)}
          {field("issue", "Issue")}
          {field("rule", "Rule / principle")}
          {field("holding", "Holding")}
          {field("notes", "Notes (optional)")}
          <div className="flex gap-2"><button className="btn-primary flex-1" disabled={pending}>Save</button><button type="button" className="btn-ghost" onClick={() => setEditing(null)}>Cancel</button></div>
        </form>
      )}
      <ul className="space-y-2">
        {list.length === 0 && <li className="card text-center text-sm text-zinc-500">No case briefs yet.</li>}
        {list.map((b) => {
          const hidden = quiz && !shown.has(b.id);
          return (
            <li key={b.id} className="card space-y-1 p-3 text-sm">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold italic">{b.name}</p>
                <div className="flex shrink-0 gap-1">
                  <button className="btn-icon text-xs" onClick={() => { setEditing(b.id); setDraft({ name: b.name, facts: b.facts, issue: b.issue, rule: b.rule, holding: b.holding, notes: b.notes ?? "" }); }}>Edit</button>
                  <button className="btn-icon text-xs text-red-600" disabled={pending} onClick={() => { if (confirm("Delete this brief?")) start(async () => { await supabase.from("case_briefs").delete().eq("id", b.id); router.refresh(); }); }}>Del</button>
                </div>
              </div>
              {b.facts && <p><b>Facts:</b> {b.facts}</p>}
              {b.issue && <p><b>Issue:</b> {b.issue}</p>}
              {hidden ? (
                <button className="btn-secondary min-h-9 text-xs" onClick={() => setShown(new Set([...shown, b.id]))}>Reveal rule &amp; holding</button>
              ) : (
                <>
                  {b.rule && <p><b>Rule:</b> {b.rule}</p>}
                  {b.holding && <p><b>Holding:</b> {b.holding}</p>}
                  {b.notes && <p className="text-zinc-500">{b.notes}</p>}
                </>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

type Answer = { id: string; prompt: string; issue: string; rule: string; application: string; conclusion: string; feedback: IracFeedback | null; created_at: string };

/** IRAC essay practice with optional AI marking. */
export function IracPractice({ unitId, answers }: { unitId: string; answers: Answer[] }) {
  const router = useRouter();
  const [d, setD] = useState({ prompt: "", issue: "", rule: "", application: "", conclusion: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<IracFeedback | null>(null);

  async function submit(mark: boolean) {
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { data, error } = await supabase.from("irac_answers").insert({ ...d, unit_id: unitId }).select("id").single();
    if (error) { setBusy(false); return setError(error.message); }
    if (mark) {
      try { setFeedback(await aiPost<IracFeedback>("/api/ai/irac", { answerId: data.id })); }
      catch (e) { setError((e as Error).message); }
    }
    setBusy(false);
    router.refresh();
  }
  const words = [d.issue, d.rule, d.application, d.conclusion].join(" ").split(/\s+/).filter(Boolean).length;
  const area = (k: keyof typeof d, label: string, hint: string, rows = 3) => (
    <div>
      <label className="label" htmlFor={`irac-${k}`}>{label}</label>
      <textarea id={`irac-${k}`} className="input" rows={rows} placeholder={hint} value={d[k]} onChange={(e) => setD({ ...d, [k]: e.target.value })} />
    </div>
  );

  return (
    <div className="space-y-3">
      <div className="card space-y-2">
        {area("prompt", "Problem question", "Paste the exam problem…", 4)}
        {area("issue", "I — Issue", "What legal question(s) arise?")}
        {area("rule", "R — Rule", "State the law with authorities (cases, statutes).")}
        {area("application", "A — Application", "Apply each element of the rule to these facts.", 6)}
        {area("conclusion", "C — Conclusion", "Advise the client.")}
        <p className="text-xs text-zinc-500">{words} words · for timed practice, start a Focus session first.</p>
        <div className="flex gap-2">
          <button className="btn-primary flex-1" disabled={busy || !d.prompt || words < 20} onClick={() => submit(true)}>{busy ? "Marking…" : "Save & mark with AI"}</button>
          <button className="btn-secondary" disabled={busy || !d.prompt} onClick={() => submit(false)}>Save only</button>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
      {feedback && <Feedback f={feedback} />}
      {answers.length > 0 && (
        <details className="card">
          <summary className="cursor-pointer text-sm font-medium">Past answers ({answers.length})</summary>
          <ul className="mt-2 space-y-2 text-sm">
            {answers.map((a) => (
              <li key={a.id} className="border-t border-zinc-100 pt-2 dark:border-zinc-800">
                <p className="line-clamp-2">{a.prompt}</p>
                <p className="text-xs text-zinc-500">{new Date(a.created_at).toLocaleDateString()}{a.feedback ? ` · ${Math.round(a.feedback.score)}/100` : ""}</p>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function Feedback({ f }: { f: IracFeedback }) {
  return (
    <div className="card space-y-2 text-sm">
      <p className="text-2xl font-bold">{Math.round(f.score)}/100</p>
      {(["issue", "rule", "application", "conclusion"] as const).map((k) => <p key={k}><b className="capitalize">{k}:</b> {f[k]}</p>)}
      {f.authorities_to_cite.length > 0 && <p><b>Authorities to use:</b> {f.authorities_to_cite.join("; ")}</p>}
      <details><summary className="cursor-pointer text-indigo-600 dark:text-indigo-400">Model outline</summary><p className="mt-1 whitespace-pre-wrap">{f.model_outline}</p></details>
    </div>
  );
}
