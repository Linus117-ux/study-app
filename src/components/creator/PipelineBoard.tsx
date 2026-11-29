"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { CLIP_STATUSES } from "@/lib/creator/util";
import { ClipEditor, type Clip, type Template } from "./ClipEditor";

const LABEL: Record<string, string> = { found: "Found", clipped: "Clipped", edited: "Edited", captioned: "Captioned", posted: "Posted" };

/** found → clipped → edited → captioned → posted. Move clips along with ← →, tap to edit. */
export function PipelineBoard({ clips, templates }: { clips: Clip[]; templates: Template[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const move = (c: Clip, dir: -1 | 1) => {
    const i = CLIP_STATUSES.indexOf(c.status) + dir;
    if (i < 0 || i >= CLIP_STATUSES.length) return;
    start(async () => {
      const status = CLIP_STATUSES[i];
      await createClient().from("clips").update({ status, ...(status === "posted" && !c.posted_at ? { posted_at: new Date().toISOString() } : {}) }).eq("id", c.id);
      router.refresh();
    });
  };
  return (
    <div className="space-y-4">
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!newTitle.trim()) return; start(async () => { await createClient().from("clips").insert({ title: newTitle.trim() }); setNewTitle(""); router.refresh(); }); }}>
        <input className="input" placeholder="New clip idea…" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} aria-label="New clip title" />
        <button className="btn-primary shrink-0" disabled={pending || !newTitle.trim()}>Add</button>
      </form>
      <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 lg:relative lg:left-1/2 lg:mx-0 lg:w-[min(1200px,94vw)] lg:-translate-x-1/2 lg:px-0">
        {CLIP_STATUSES.map((status) => {
          const items = clips.filter((c) => c.status === status);
          return (
            <section key={status} className="w-72 shrink-0 snap-start" aria-label={LABEL[status]}>
              <h2 className="mb-2 text-sm font-semibold text-zinc-500">{LABEL[status]} ({items.length})</h2>
              <ul className="space-y-2">
                {items.map((c) =>
                  editing === c.id ? (
                    <li key={c.id}><ClipEditor clip={c} templates={templates} onClose={() => setEditing(null)} /></li>
                  ) : (
                    <li key={c.id} className="card p-3">
                      <button className="block w-full text-left" onClick={() => setEditing(c.id)}>
                        <p className="text-sm font-medium">{c.title}</p>
                        <p className="text-xs text-zinc-500">
                          {c.type}{c.scheduled_at ? ` · ${new Date(c.scheduled_at).toLocaleString(undefined, { weekday: "short", hour: "2-digit", minute: "2-digit" })}` : ""}
                          {c.source?.permission === "unknown" ? " · permission?" : ""}
                        </p>
                      </button>
                      <div className="mt-2 flex justify-between">
                        <button className="btn-icon" disabled={pending || status === "found"} onClick={() => move(c, -1)} aria-label="Move back">←</button>
                        <button className="btn-icon" disabled={pending || status === "posted"} onClick={() => move(c, 1)} aria-label={`Move to ${LABEL[CLIP_STATUSES[CLIP_STATUSES.indexOf(status) + 1]] ?? ""}`}>→</button>
                      </div>
                    </li>
                  ),
                )}
                {items.length === 0 && <li className="rounded-xl border border-dashed border-zinc-300 p-4 text-center text-xs text-zinc-400 dark:border-zinc-700">Empty</li>}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
