"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { aiPost } from "@/lib/ai/client";
import type { Solved } from "@/lib/ai/schemas";
import { MathText } from "../MathText";

type Unit = { id: string; name: string; chapters: { id: string; title: string }[] };

/** Downscale big phone photos before upload (keeps requests small and fast). */
async function shrink(file: File, max = 1800): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size < 3_000_000) return file;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((res) => canvas.toBlob((b) => res(b!), "image/jpeg", 0.88));
}

export function PhotoSolver({ units }: { units: Unit[] }) {
  const [unitId, setUnitId] = useState("");
  const [chapterId, setChapterId] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<(Solved & { cached?: boolean }) | null>(null);
  const [saved, setSaved] = useState(false);
  const unit = units.find((u) => u.id === unitId);

  async function solve(file: File | undefined) {
    if (!file) return;
    setError(null);
    setResult(null);
    setSaved(false);
    setPreview(URL.createObjectURL(file));
    setBusy(true);
    try {
      const form = new FormData();
      form.append("image", new File([await shrink(file)], "question.jpg", { type: "image/jpeg" }));
      if (unit) form.append("unit", unit.name);
      setResult(await aiPost<Solved>("/api/ai/solve", form));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!result || !chapterId) return;
    const { error } = await createClient()
      .from("questions")
      .insert({ chapter_id: chapterId, question: result.question, solution: `${result.solution}\n\n**Answer:** ${result.final_answer}`, source: "Photo solver", ai_generated: true });
    if (error) setError(error.message);
    else setSaved(true);
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="label" htmlFor="solve-unit">Unit (optional)</label>
          <select id="solve-unit" className="input" value={unitId} onChange={(e) => { setUnitId(e.target.value); setChapterId(""); }}>
            <option value="">Any</option>
            {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="solve-chapter">Save to chapter</label>
          <select id="solve-chapter" className="input" value={chapterId} disabled={!unit} onChange={(e) => setChapterId(e.target.value)}>
            <option value="">—</option>
            {unit?.chapters.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </div>
      </div>
      <label className="btn-primary min-h-16 w-full cursor-pointer text-base">
        {busy ? "Solving… (up to a minute)" : "Take or choose a photo"}
        <input type="file" accept="image/*" capture="environment" className="sr-only" disabled={busy} onChange={(e) => solve(e.target.files?.[0])} />
      </label>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {preview && <img src={preview} alt="Your question" className="max-h-64 w-full rounded-2xl object-contain" />}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {result && (
        <div className="space-y-3">
          <div className="card">
            <p className="label">Question · {result.topic}</p>
            <MathText text={result.question} />
          </div>
          <div className="card">
            <p className="label">Worked solution</p>
            <MathText text={result.solution} />
            <p className="mt-3 font-semibold">Answer: <MathText text={result.final_answer} inline /></p>
          </div>
          <button className="btn-secondary w-full" disabled={!chapterId || saved} onClick={save}>
            {saved ? "Saved to question bank ✓" : chapterId ? "Save to question bank" : "Pick a chapter to save it"}
          </button>
        </div>
      )}
    </div>
  );
}
