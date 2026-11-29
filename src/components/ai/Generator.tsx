"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { aiPost } from "@/lib/ai/client";
import type { Generated } from "@/lib/ai/schemas";
import { MathText } from "../MathText";

/**
 * AI proposes flashcards and questions from a file or pasted notes; you tick what to keep.
 * Saved items remember the file they came from.
 */
export function Generator({
  chapters,
  defaultChapterId,
  fileId,
  allowPaste = false,
}: {
  chapters: { id: string; title: string }[];
  defaultChapterId?: string;
  fileId?: string;
  allowPaste?: boolean;
}) {
  const router = useRouter();
  const [chapterId, setChapterId] = useState(defaultChapterId ?? chapters[0]?.id ?? "");
  const [text, setText] = useState("");
  const [nCards, setNCards] = useState(15);
  const [nQuestions, setNQuestions] = useState(5);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<(Generated & { cached: boolean }) | null>(null);
  const [pickCards, setPickCards] = useState<Set<number>>(new Set());
  const [pickQs, setPickQs] = useState<Set<number>>(new Set());
  const [saved, setSaved] = useState<string | null>(null);

  async function generate(refresh = false) {
    setBusy(true);
    setError(null);
    setSaved(null);
    try {
      const r = await aiPost<Generated & { cached: boolean }>("/api/ai/generate", {
        chapterId,
        fileId,
        text: fileId ? undefined : text,
        cards: nCards,
        questions: nQuestions,
        refresh,
      });
      setResult(r);
      setPickCards(new Set(r.cards.map((_, i) => i)));
      setPickQs(new Set(r.questions.map((_, i) => i)));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!result) return;
    setBusy(true);
    const supabase = createClient();
    const cards = result.cards
      .filter((_, i) => pickCards.has(i))
      .map((c) => ({ chapter_id: chapterId, front: c.front, back: c.back, ai_generated: true, source_file_id: fileId ?? null }));
    const qs = result.questions
      .filter((_, i) => pickQs.has(i))
      .map((q) => ({
        chapter_id: chapterId,
        question: q.question,
        solution: q.solution,
        marks: q.marks,
        source: "AI-generated",
        ai_generated: true,
        source_file_id: fileId ?? null,
      }));
    const [a, b] = await Promise.all([
      cards.length ? supabase.from("flashcards").insert(cards) : Promise.resolve({ error: null }),
      qs.length ? supabase.from("questions").insert(qs) : Promise.resolve({ error: null }),
    ]);
    setBusy(false);
    if (a.error || b.error) return setError((a.error ?? b.error)!.message);
    setSaved(`Saved ${cards.length} cards and ${qs.length} questions to ${chapters.find((c) => c.id === chapterId)?.title}.`);
    setResult(null);
    router.refresh();
  }

  const toggle = (set: Set<number>, i: number, update: (s: Set<number>) => void) => {
    const next = new Set(set);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    update(next);
  };

  return (
    <div className="space-y-3">
      {chapters.length > 1 && (
        <div>
          <label className="label" htmlFor="gen-chapter">Save into chapter</label>
          <select id="gen-chapter" className="input" value={chapterId} onChange={(e) => setChapterId(e.target.value)}>
            {chapters.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </div>
      )}
      {chapters.length === 0 && <p className="text-sm text-amber-600">Add a chapter to this unit first, then generate into it.</p>}
      {allowPaste && !fileId && (
        <textarea className="input min-h-32" placeholder="Paste notes here…" value={text} onChange={(e) => setText(e.target.value)} aria-label="Notes to generate from" />
      )}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="label" htmlFor="gen-cards">Flashcards</label>
          <input id="gen-cards" className="input" type="number" min={0} max={60} value={nCards} onChange={(e) => setNCards(Number(e.target.value))} />
        </div>
        <div>
          <label className="label" htmlFor="gen-qs">Questions</label>
          <input id="gen-qs" className="input" type="number" min={0} max={30} value={nQuestions} onChange={(e) => setNQuestions(Number(e.target.value))} />
        </div>
      </div>
      <button className="btn-primary w-full" disabled={busy || !chapterId || (!fileId && !text.trim())} onClick={() => generate()}>
        {busy && !result ? "Generating… (can take a minute)" : "Generate flashcards & questions"}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {saved && <p className="text-sm text-emerald-600">{saved}</p>}

      {result && (
        <div className="space-y-3">
          <p className="text-xs text-zinc-500">
            Tick what to keep.{result.cached && " (Saved result — no new AI cost.)"}{" "}
            <button className="underline" onClick={() => generate(true)} disabled={busy}>Regenerate</button>
          </p>
          {result.cards.length > 0 && <p className="label">Flashcards ({pickCards.size}/{result.cards.length})</p>}
          <ul className="space-y-2">
            {result.cards.map((c, i) => (
              <li key={i}>
                <label className="card flex cursor-pointer gap-3 p-3 text-sm">
                  <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-indigo-600" checked={pickCards.has(i)} onChange={() => toggle(pickCards, i, setPickCards)} aria-label={`Keep card ${i + 1}`} />
                  <span className="min-w-0 flex-1">
                    <MathText text={c.front} className="font-medium" />
                    <MathText text={c.back} className="mt-1 text-zinc-500" />
                  </span>
                </label>
              </li>
            ))}
          </ul>
          {result.questions.length > 0 && <p className="label">Questions ({pickQs.size}/{result.questions.length})</p>}
          <ul className="space-y-2">
            {result.questions.map((q, i) => (
              <li key={i}>
                <label className="card flex cursor-pointer gap-3 p-3 text-sm">
                  <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-indigo-600" checked={pickQs.has(i)} onChange={() => toggle(pickQs, i, setPickQs)} aria-label={`Keep question ${i + 1}`} />
                  <span className="min-w-0 flex-1">
                    <MathText text={q.question} className="font-medium" />
                    <details className="mt-1 text-zinc-500">
                      <summary className="cursor-pointer text-xs">Solution{q.marks != null ? ` · ${q.marks} marks` : ""}</summary>
                      <MathText text={q.solution} className="mt-1" />
                    </details>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <button className="btn-primary sticky bottom-20 w-full" disabled={busy || pickCards.size + pickQs.size === 0} onClick={save}>
            Save {pickCards.size} cards + {pickQs.size} questions
          </button>
        </div>
      )}
    </div>
  );
}
