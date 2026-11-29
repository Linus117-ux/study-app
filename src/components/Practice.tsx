"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { aiPost } from "@/lib/ai/client";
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
  type?: string; // open | mcq | short | calculation
  options?: string[] | null; // multiple choice
  answer?: string | null;
  difficulty?: string | null;
};

/** One question at a time: attempt, reveal the worked solution, self-mark. Wrong answers go to the mistake log. */
export function Practice({ questions, doneHref, doneLabel }: { questions: PracticeQuestion[]; doneHref: string; doneLabel: string }) {
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [results, setResults] = useState<boolean[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [picked, setPicked] = useState<string | null>(null);
  const [hints, setHints] = useState<{ level: number; text: string }[]>([]);
  const [hintBusy, setHintBusy] = useState(false);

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

  function mark(correct: boolean, given: string = answer) {
    start(async () => {
      setError(null);
      const { error } = await createClient()
        .from("question_attempts")
        .insert({ question_id: q.id, correct, answer: given.trim() || null });
      if (error) return setError(`Couldn't save: ${error.message}`);
      setResults([...results, correct]);
      setIndex(index + 1);
      setAnswer("");
      setRevealed(false);
      setHints([]);
      setPicked(null);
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

      {q.difficulty && <p className="-mt-2 text-xs text-zinc-500 capitalize">{q.difficulty}{q.type && q.type !== "open" ? ` · ${q.type === "mcq" ? "multiple choice" : q.type}` : ""}</p>}
      {q.type === "mcq" && q.options && q.options.length > 1 ? (
        <div className="space-y-2">
          {q.options.map((o, j) => {
            const isAnswer = o === q.answer;
            const state = picked === null ? "" : isAnswer ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10" : picked === o ? "border-red-500 bg-red-50 dark:bg-red-500/10" : "opacity-60";
            return (
              <button key={j} disabled={picked !== null || pending} onClick={() => setPicked(o)}
                className={`card flex w-full items-start gap-2 p-3 text-left text-sm ${state}`}>
                <span className="font-semibold">{String.fromCharCode(65 + j)}.</span>
                <MathText text={o} inline />
              </button>
            );
          })}
          {picked !== null && (
            <>
              <div className="card">
                <p className={`font-semibold ${picked === q.answer ? "text-emerald-600" : "text-red-600"}`}>{picked === q.answer ? "Correct ✓" : "Not quite"}</p>
                {q.solution && <MathText text={q.solution} className="mt-1 text-sm" />}
              </div>
              <button className="btn-primary min-h-14 w-full" disabled={pending} onClick={() => mark(picked === q.answer, picked)}>Next</button>
            </>
          )}
        </div>
      ) : !revealed ? (
        <>
          <textarea className="input min-h-28" placeholder="Work it out here (optional)…" value={answer} onChange={(e) => setAnswer(e.target.value)} aria-label="Your answer" />
          {hints.map((h, i) => (
            <div key={i} className="rounded-xl bg-amber-50 p-3 text-sm dark:bg-amber-500/10">
              <p className="label">{h.level === 1 ? "Nudge" : "Next step"}</p>
              <MathText text={h.text} />
            </div>
          ))}
          <div className="flex items-center gap-2 text-sm">
            <span className="text-zinc-500">I&apos;m stuck:</span>
            {[1, 2].map((level) => (
              <button key={level} className="btn-ghost min-h-9 border border-zinc-300 text-xs dark:border-zinc-700" disabled={hintBusy}
                onClick={async () => {
                  setHintBusy(true);
                  setError(null);
                  try {
                    const r = await aiPost<{ hint: string }>("/api/ai/hint", { questionId: q.id, level, work: answer });
                    setHints((h) => [...h, { level, text: r.hint }]);
                  } catch (e) {
                    setError((e as Error).message);
                  } finally {
                    setHintBusy(false);
                  }
                }}>
                {hintBusy ? "…" : level === 1 ? "Nudge" : "Next step"}
              </button>
            ))}
            <button className="btn-ghost min-h-9 border border-zinc-300 text-xs dark:border-zinc-700" onClick={() => setRevealed(true)}>Full solution</button>
          </div>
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
