"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { MathText } from "./MathText";

export type PracticeQuestion = {
  id: string;
  question: string;
  solution: string;
  marks: number | null;
  source: string | null;
  chapter: string;
  unit: string;
  colour: string;
  streak?: number; // correct answers in a row, for mistake-log questions
};

/** One question at a time: attempt, reveal the worked solution, self-mark. Wrong answers go to the mistake log. */
export function Practice({ questions, doneHref, doneLabel }: { questions: PracticeQuestion[]; doneHref: string; doneLabel: string }) {
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [results, setResults] = useState<boolean[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (questions.length === 0) {
    return (
      <div className="card text-center">
        <p className="text-zinc-500">Nothing to practise here right now.</p>
        <Link href={doneHref} className="btn-secondary mt-4">{doneLabel}</Link>
      </div>
    );
  }

  if (index >= questions.length) {
    const right = results.filter(Boolean).length;
    return (
      <div className="card text-center">
        <p className="text-4xl font-bold">{right}/{results.length}</p>
        <p className="mt-1 text-zinc-500">answered correctly</p>
        {results.length - right > 0 && (
          <p className="mt-3 text-sm">{results.length - right} question{results.length - right === 1 ? "" : "s"} saved to your mistake log.</p>
        )}
        <div className="mt-5 flex justify-center gap-2">
          <Link href={doneHref} className="btn-primary">{doneLabel}</Link>
          <Link href="/mistakes" className="btn-secondary">Mistake log</Link>
        </div>
      </div>
    );
  }

  const q = questions[index];

  function mark(correct: boolean) {
    start(async () => {
      setError(null);
      const { error } = await createClient()
        .from("question_attempts")
        .insert({ question_id: q.id, correct, answer: answer.trim() || null });
      if (error) return setError(`Couldn't save: ${error.message}`);
      setResults([...results, correct]);
      setIndex(index + 1);
      setAnswer("");
      setRevealed(false);
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-zinc-500">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ background: q.colour }} />
          {q.unit} · {q.chapter}
        </span>
        <span>{index + 1} / {questions.length}</span>
      </div>
      <div className="card">
        <MathText text={q.question} className="text-base" />
        <p className="mt-3 flex flex-wrap gap-2 text-xs text-zinc-500">
          {q.marks != null && <span>{q.marks} marks</span>}
          {q.source && <span>{q.source}</span>}
          {q.streak !== undefined && <span>{q.streak}/3 correct in a row</span>}
        </p>
      </div>

      {!revealed ? (
        <>
          <textarea className="input min-h-28" placeholder="Work it out here (optional)…" value={answer} onChange={(e) => setAnswer(e.target.value)} aria-label="Your answer" />
          <button className="btn-primary w-full" onClick={() => setRevealed(true)}>Show solution</button>
        </>
      ) : (
        <>
          <div className="card border-indigo-200 dark:border-indigo-900">
            <p className="label">Worked solution</p>
            {q.solution ? <MathText text={q.solution} /> : <p className="text-sm text-zinc-500">No solution saved for this question.</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button className="btn min-h-14 bg-red-600 text-white hover:bg-red-500" disabled={pending} onClick={() => mark(false)}>Got it wrong</button>
            <button className="btn min-h-14 bg-emerald-600 text-white hover:bg-emerald-500" disabled={pending} onClick={() => mark(true)}>Got it right</button>
          </div>
        </>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
