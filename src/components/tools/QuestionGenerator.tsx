"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { GENERATORS, type Generated } from "@/lib/tools/generators";
import { MathText } from "../MathText";

/** Endless random-number practice with instant marking. Wrong answers can be sent to the question bank (and so the mistake log). */
export function QuestionGenerator({ unitKey, chapters }: { unitKey?: string; chapters: { id: string; title: string }[] }) {
  const gens = GENERATORS.filter((g) => !unitKey || g.unitKey === unitKey);
  const [gen, setGen] = useState(gens[0]?.key ?? "");
  const [q, setQ] = useState<Generated | null>(null);
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<boolean | null>(null);
  const [score, setScore] = useState({ right: 0, done: 0 });
  const [chapterId, setChapterId] = useState(chapters[0]?.id ?? "");
  const [saved, setSaved] = useState(false);

  const next = () => { setQ(gens.find((g) => g.key === gen)!.make()); setAnswer(""); setResult(null); setSaved(false); };
  function check() {
    if (!q) return;
    const ok = Math.abs(Number(answer) - q.answer) <= q.tolerance;
    setResult(ok);
    setScore((s) => ({ right: s.right + (ok ? 1 : 0), done: s.done + 1 }));
  }
  async function saveWrong() {
    if (!q || !chapterId) return;
    const supabase = createClient();
    const { data } = await supabase.from("questions").insert({ chapter_id: chapterId, question: q.question, solution: q.solution, source: "Random practice" }).select("id").single();
    if (data) await supabase.from("question_attempts").insert({ question_id: data.id, correct: false, answer });
    setSaved(true);
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <select className="input" value={gen} onChange={(e) => { setGen(e.target.value); setQ(null); }} aria-label="Question type">
          {gens.map((g) => <option key={g.key} value={g.key}>{g.label}</option>)}
        </select>
        <button className="btn-primary shrink-0" onClick={next}>{q ? "New" : "Start"}</button>
      </div>
      {score.done > 0 && <p className="text-xs text-zinc-500">Score {score.right}/{score.done}</p>}
      {q && (
        <>
          <MathText className="card" text={q.question} />
          <div className="flex gap-2">
            <input className="input" inputMode="decimal" value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Your answer" aria-label="Your answer" onKeyDown={(e) => e.key === "Enter" && check()} />
            <button className="btn-primary shrink-0" disabled={!answer || result !== null} onClick={check}>Check</button>
          </div>
          {result !== null && (
            <div className={`card ${result ? "border-emerald-400" : "border-red-400"}`}>
              <p className="font-semibold">{result ? "Correct ✓" : `Not quite — answer ${Number(q.answer.toFixed(4))}`}</p>
              <MathText text={q.solution} className="mt-2 text-sm" />
              {!result && chapters.length > 0 && (
                <div className="mt-3 flex gap-2">
                  <select className="input" value={chapterId} onChange={(e) => setChapterId(e.target.value)} aria-label="Chapter">{chapters.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select>
                  <button className="btn-secondary shrink-0" disabled={saved} onClick={saveWrong}>{saved ? "In mistake log ✓" : "Add to mistake log"}</button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
