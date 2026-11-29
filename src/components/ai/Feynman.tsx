"use client";

import { useState } from "react";
import { aiPost } from "@/lib/ai/client";
import type { Feynman as Result } from "@/lib/ai/schemas";
import { MathText } from "../MathText";

/** Explain it back in your own words; the AI marks gaps and misconceptions. */
export function Feynman({ chapterId, topics }: { chapterId: string; topics: string[] }) {
  const [concept, setConcept] = useState(topics[0] ?? "");
  const [explanation, setExplanation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  async function check(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      setResult(await aiPost<Result>("/api/ai/feynman", { chapterId, concept, explanation }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={check} className="space-y-3">
      <div>
        <label className="label" htmlFor="fey-concept">Concept</label>
        <input id="fey-concept" className="input" list="fey-topics" value={concept} onChange={(e) => setConcept(e.target.value)} placeholder="e.g. Central limit theorem" required />
        <datalist id="fey-topics">{topics.map((t) => <option key={t} value={t} />)}</datalist>
      </div>
      <div>
        <label className="label" htmlFor="fey-text">Explain it simply, as if to a friend</label>
        <textarea id="fey-text" className="input min-h-32" value={explanation} onChange={(e) => setExplanation(e.target.value)} required minLength={20} />
      </div>
      <button className="btn-primary w-full" disabled={busy}>{busy ? "Checking…" : "Check my explanation"}</button>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {result && (
        <div className="space-y-2 rounded-xl bg-zinc-50 p-3 text-sm dark:bg-zinc-950">
          <p className="text-2xl font-bold" style={{ color: result.score >= 80 ? "#16a34a" : result.score >= 50 ? "#ca8a04" : "#dc2626" }}>{Math.round(result.score)}/100</p>
          <p>{result.verdict}</p>
          {result.gaps.length > 0 && (
            <div>
              <p className="label">Missing</p>
              <ul className="list-disc space-y-1 pl-5">{result.gaps.map((g, i) => <li key={i}><MathText text={g} /></li>)}</ul>
            </div>
          )}
          {result.misconceptions.length > 0 && (
            <div>
              <p className="label">Not quite right</p>
              <ul className="list-disc space-y-1 pl-5 text-red-700 dark:text-red-300">{result.misconceptions.map((g, i) => <li key={i}><MathText text={g} /></li>)}</ul>
            </div>
          )}
          <details>
            <summary className="cursor-pointer text-indigo-600 dark:text-indigo-400">A clear explanation</summary>
            <MathText text={result.improved_explanation} className="mt-1" />
          </details>
        </div>
      )}
    </form>
  );
}
