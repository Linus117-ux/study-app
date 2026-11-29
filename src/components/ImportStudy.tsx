"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { buildPrompt, parseImport, solutionText, type ImportResult } from "@/lib/import";
import { MathText } from "./MathText";

type Unit = { id: string; name: string; chapters: { id: string; title: string }[] };
const NEW = "__new__";

/**
 * Bring-your-own-AI: copy a ready prompt into Claude or ChatGPT (with your notes attached),
 * paste the JSON reply back, tick what to keep, and save it into a unit's chapter.
 */
export function ImportStudy({ units, initialUnit, initialChapter }: { units: Unit[]; initialUnit?: string; initialChapter?: string }) {
  const [unitId, setUnitId] = useState(initialUnit && units.some((u) => u.id === initialUnit) ? initialUnit : units[0]?.id ?? "");
  const unit = units.find((u) => u.id === unitId);
  const [chapterId, setChapterId] = useState(initialChapter ?? unit?.chapters[0]?.id ?? NEW);
  const [newChapter, setNewChapter] = useState("");
  const [nCards, setNCards] = useState(20);
  const [nQs, setNQs] = useState(10);
  const [copied, setCopied] = useState(false);
  const [reply, setReply] = useState("");
  const [result, setResult] = useState<ImportResult | null>(null);
  const [pickC, setPickC] = useState<Set<number>>(new Set());
  const [pickQ, setPickQ] = useState<Set<number>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<{ chapterId: string; cards: number; qs: number } | null>(null);

  const chapterTitle = chapterId === NEW ? newChapter.trim() : unit?.chapters.find((c) => c.id === chapterId)?.title ?? "";
  const prompt = useMemo(() => buildPrompt(unit?.name ?? "", chapterTitle || "(chapter name)", nCards, nQs), [unit, chapterTitle, nCards, nQs]);

  function parse(text = reply) {
    setError(null);
    setSaved(null);
    try {
      const r = parseImport(text);
      setResult(r);
      setPickC(new Set(r.flashcards.map((_, i) => i)));
      setPickQ(new Set(r.questions.map((_, i) => i)));
      // If no chapter is chosen yet, use the chapter named in the reply (existing or new)
      if (chapterId === NEW && !newChapter.trim() && r.chapter) {
        const match = unit?.chapters.find((c) => c.title.toLowerCase() === r.chapter.toLowerCase());
        if (match) setChapterId(match.id);
        else setNewChapter(r.chapter);
      }
    } catch (e) {
      setResult(null);
      setError((e as Error).message);
    }
  }

  async function save() {
    if (!result || !unit) return;
    setBusy(true);
    setError(null);
    const supabase = createClient();
    let target = chapterId;
    if (target === NEW) {
      if (!newChapter.trim()) { setBusy(false); return setError("Name the new chapter."); }
      const { data, error } = await supabase.from("chapters").insert({ unit_id: unit.id, title: newChapter.trim(), position: unit.chapters.length }).select("id").single();
      if (error) { setBusy(false); return setError(error.message); }
      target = data.id;
    }
    const cards = result.flashcards.filter((_, i) => pickC.has(i)).map((c) => ({ chapter_id: target, front: c.front, back: c.back, ai_generated: true }));
    const qs = result.questions.filter((_, i) => pickQ.has(i)).map((q) => ({
      chapter_id: target,
      question: q.question,
      solution: solutionText(q),
      type: q.type,
      options: q.type === "mcq" ? q.options : null,
      answer: q.answer || null,
      difficulty: q.difficulty,
      source: "Imported from AI chat",
      ai_generated: true,
    }));
    const [a, b] = await Promise.all([
      cards.length ? supabase.from("flashcards").insert(cards) : Promise.resolve({ error: null }),
      qs.length ? supabase.from("questions").insert(qs) : Promise.resolve({ error: null }),
    ]);
    setBusy(false);
    if (a.error || b.error) return setError((a.error ?? b.error)!.message);
    setSaved({ chapterId: target, cards: cards.length, qs: qs.length });
    setResult(null);
    setReply("");
  }

  const toggle = (s: Set<number>, i: number, set: (n: Set<number>) => void) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); set(n); };

  return (
    <div className="space-y-5">
      <section className="card space-y-3">
        <p className="label">1 · Where should it go?</p>
        <div className="grid grid-cols-2 gap-2">
          <select className="input" value={unitId} onChange={(e) => { setUnitId(e.target.value); setChapterId(units.find((u) => u.id === e.target.value)?.chapters[0]?.id ?? NEW); }} aria-label="Unit">
            {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
          <select className="input" value={chapterId} onChange={(e) => setChapterId(e.target.value)} aria-label="Chapter">
            {unit?.chapters.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            <option value={NEW}>+ New chapter…</option>
          </select>
        </div>
        {chapterId === NEW && <input className="input" placeholder="New chapter name, e.g. Chapter 3 – Capital Budgeting" value={newChapter} onChange={(e) => setNewChapter(e.target.value)} aria-label="New chapter name" />}
        <div className="grid grid-cols-2 gap-2">
          <label className="text-sm">Flashcards <input className="input mt-1" type="number" min={0} max={100} value={nCards} onChange={(e) => setNCards(Number(e.target.value))} aria-label="Number of flashcards" /></label>
          <label className="text-sm">Questions <input className="input mt-1" type="number" min={0} max={50} value={nQs} onChange={(e) => setNQs(Number(e.target.value))} aria-label="Number of questions" /></label>
        </div>
      </section>

      <section className="card space-y-3">
        <p className="label">2 · Copy the prompt into your AI chat</p>
        <p className="text-sm text-zinc-500">Open Claude or ChatGPT, <b>attach your notes</b> (PDF, slides or photos), paste this prompt and send. Uses your own chat subscription, so no API key or extra cost.</p>
        <textarea className="input font-mono text-xs" rows={7} readOnly value={prompt} aria-label="Prompt" onFocus={(e) => e.target.select()} />
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary flex-1" onClick={async () => { await navigator.clipboard.writeText(prompt); setCopied(true); setTimeout(() => setCopied(false), 2000); }}>
            {copied ? "Copied ✓" : "Copy prompt"}
          </button>
          <a className="btn-secondary" href="https://claude.ai/new" target="_blank" rel="noopener noreferrer">Open Claude</a>
          <a className="btn-secondary" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">Open ChatGPT</a>
        </div>
      </section>

      <section className="card space-y-3">
        <p className="label">3 · Paste the reply</p>
        <textarea className="input font-mono text-xs" rows={7} placeholder='{ "unit": "...", "flashcards": [...], "questions": [...] }' value={reply} onChange={(e) => setReply(e.target.value)} aria-label="AI reply" />
        <div className="flex gap-2">
          <button className="btn-primary flex-1" disabled={!reply.trim()} onClick={() => parse()}>Check reply</button>
          <label className="btn-secondary cursor-pointer">
            Upload .json
            <input type="file" accept=".json,application/json,text/plain" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { const t = await f.text(); setReply(t); parse(t); } }} />
          </label>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        {saved && (
          <div className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
            Saved {saved.cards} flashcards and {saved.qs} questions. <Link className="underline" href={`/chapters/${saved.chapterId}`}>Open the chapter →</Link>
          </div>
        )}
      </section>

      {result && (
        <section className="space-y-3">
          <p className="text-sm">
            Found <b>{result.flashcards.length}</b> flashcards and <b>{result.questions.length}</b> questions{result.chapter ? ` for “${result.chapter}”` : ""}. Saving into <b>{unit?.name} · {chapterTitle || "new chapter"}</b>.
          </p>
          {result.unit && unit && result.unit.toLowerCase() !== unit.name.toLowerCase() && (
            <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">The reply says unit “{result.unit}”, but you picked {unit.name}. Change the unit above if that&apos;s wrong.</p>
          )}
          {result.warnings.map((w, i) => <p key={i} className="text-xs text-amber-700 dark:text-amber-400">⚠ {w}</p>)}
          {result.flashcards.length > 0 && <p className="label">Flashcards ({pickC.size}/{result.flashcards.length})</p>}
          <ul className="space-y-2">
            {result.flashcards.map((c, i) => (
              <li key={i}>
                <label className="card flex cursor-pointer gap-3 p-3 text-sm">
                  <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-indigo-600" checked={pickC.has(i)} onChange={() => toggle(pickC, i, setPickC)} aria-label={`Keep card ${i + 1}`} />
                  <span className="min-w-0 flex-1"><MathText text={c.front} className="font-medium" /><MathText text={c.back} className="mt-1 text-zinc-500" /></span>
                </label>
              </li>
            ))}
          </ul>
          {result.questions.length > 0 && <p className="label">Questions ({pickQ.size}/{result.questions.length})</p>}
          <ul className="space-y-2">
            {result.questions.map((q, i) => (
              <li key={i}>
                <label className="card flex cursor-pointer gap-3 p-3 text-sm">
                  <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-indigo-600" checked={pickQ.has(i)} onChange={() => toggle(pickQ, i, setPickQ)} aria-label={`Keep question ${i + 1}`} />
                  <span className="min-w-0 flex-1 space-y-1">
                    <span className="flex gap-1">
                      <span className="chip bg-zinc-100 dark:bg-zinc-800">{q.type === "mcq" ? "Multiple choice" : q.type === "calculation" ? "Calculation" : "Short answer"}</span>
                      {q.difficulty && <span className="chip bg-zinc-100 capitalize dark:bg-zinc-800">{q.difficulty}</span>}
                    </span>
                    <MathText text={q.question} className="font-medium" />
                    {q.type === "mcq" && (
                      <ul className="space-y-0.5">
                        {q.options.map((o, j) => <li key={j} className={o === q.answer ? "font-semibold text-emerald-700 dark:text-emerald-400" : "text-zinc-500"}>{String.fromCharCode(65 + j)}. <MathText text={o} inline />{o === q.answer ? " ✓" : ""}</li>)}
                      </ul>
                    )}
                    <details className="text-zinc-500"><summary className="cursor-pointer text-xs">Answer &amp; working</summary><MathText text={solutionText(q)} className="mt-1" /></details>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <button className="btn-primary sticky bottom-20 w-full" disabled={busy || pickC.size + pickQ.size === 0} onClick={save}>
            {busy ? "Saving…" : `Save ${pickC.size} cards + ${pickQ.size} questions`}
          </button>
        </section>
      )}
    </div>
  );
}
