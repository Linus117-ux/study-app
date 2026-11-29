"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { aiPost } from "@/lib/ai/client";
import type { Syllabus } from "@/lib/ai/schemas";

/** Paste a course outline (or pick an uploaded PDF); AI proposes chapters and topics; you confirm. */
export function SyllabusImport({ unitId, files, existingCount }: { unitId: string; files: { id: string; name: string }[]; existingCount: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [fileId, setFileId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [proposal, setProposal] = useState<Syllabus | null>(null);
  const [pick, setPick] = useState<Set<number>>(new Set());

  async function propose() {
    setBusy(true);
    setError(null);
    try {
      const r = await aiPost<Syllabus>("/api/ai/syllabus", { unitId, text: fileId ? undefined : text, fileId: fileId || undefined });
      setProposal(r);
      setPick(new Set(r.chapters.map((_, i) => i)));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    if (!proposal) return;
    setBusy(true);
    const supabase = createClient();
    const chosen = proposal.chapters.filter((_, i) => pick.has(i));
    const { data: created, error } = await supabase
      .from("chapters")
      .insert(chosen.map((c, i) => ({ unit_id: unitId, title: c.title, position: existingCount + i })))
      .select("id, title");
    if (error) {
      setBusy(false);
      return setError(error.message);
    }
    const topics = (created ?? []).flatMap((ch) => {
      const src = chosen.find((c) => c.title === ch.title);
      return (src?.topics ?? []).map((t, i) => ({ chapter_id: ch.id, title: t, position: i }));
    });
    if (topics.length) await supabase.from("topics").insert(topics);
    setBusy(false);
    setProposal(null);
    setOpen(false);
    router.refresh();
  }

  if (!open) return <button className="btn-secondary w-full" onClick={() => setOpen(true)}>Import chapters from course outline (AI)</button>;

  return (
    <div className="card space-y-3">
      <p className="text-sm font-medium">Import from course outline</p>
      {!proposal ? (
        <>
          {files.length > 0 && (
            <select className="input" value={fileId} onChange={(e) => setFileId(e.target.value)} aria-label="Outline file">
              <option value="">Paste text instead</option>
              {files.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          )}
          {!fileId && <textarea className="input min-h-40" placeholder="Paste the course outline…" value={text} onChange={(e) => setText(e.target.value)} aria-label="Course outline" />}
          <div className="flex gap-2">
            <button className="btn-primary flex-1" disabled={busy || (!fileId && !text.trim())} onClick={propose}>{busy ? "Reading outline…" : "Propose chapters"}</button>
            <button className="btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </>
      ) : (
        <>
          <ul className="space-y-1">
            {proposal.chapters.map((c, i) => (
              <li key={i}>
                <label className="flex cursor-pointer gap-3 py-1 text-sm">
                  <input type="checkbox" className="mt-0.5 h-5 w-5 accent-indigo-600" checked={pick.has(i)}
                    onChange={() => setPick((p) => { const n = new Set(p); if (n.has(i)) n.delete(i); else n.add(i); return n; })} />
                  <span>
                    <span className="font-medium">{c.title}</span>
                    {c.topics.length > 0 && <span className="block text-xs text-zinc-500">{c.topics.join(" · ")}</span>}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <button className="btn-primary flex-1" disabled={busy || pick.size === 0} onClick={confirm}>Add {pick.size} chapters</button>
            <button className="btn-ghost" onClick={() => setProposal(null)}>Back</button>
          </div>
        </>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
