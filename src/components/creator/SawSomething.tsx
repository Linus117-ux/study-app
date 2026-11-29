"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { platformOf } from "@/lib/creator/util";

/** Save a link to the creator inbox without opening it — for mid-study distractions. */
export function SawSomething({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [note, setNote] = useState("");
  const [news, setNews] = useState(false);
  const [state, setState] = useState<"idle" | "saving" | "saved" | string>("idle");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    let u = url.trim();
    if (!/^https?:\/\//i.test(u)) u = `https://${u}`;
    setState("saving");
    const { error } = await createClient().from("creator_sources").insert({ url: u, notes: note || null, platform: platformOf(u), is_news: news });
    if (error) return setState(error.message);
    setState("saved");
    setUrl("");
    setNote("");
    setNews(false);
    setTimeout(() => { setOpen(false); setState("idle"); }, 1200);
  }

  if (!open) {
    return (
      <button className={compact ? "btn-ghost min-h-9 border border-zinc-300 text-xs dark:border-zinc-700" : "btn-secondary w-full"} onClick={() => setOpen(true)}>
        👀 Saw something? Save it for later
      </button>
    );
  }
  return (
    <form onSubmit={save} className="card space-y-2">
      <p className="text-sm font-medium">Save to channel inbox — don&apos;t open it now</p>
      <input className="input" type="url" inputMode="url" required autoFocus placeholder="Paste the link" value={url} onChange={(e) => setUrl(e.target.value)} aria-label="Link to save" />
      <input className="input" placeholder="What's the moment? (optional)" value={note} onChange={(e) => setNote(e.target.value)} aria-label="Note" />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5 accent-indigo-600" checked={news} onChange={(e) => setNews(e.target.checked)} /> Same-day news (gets the priority window)</label>
      <div className="flex gap-2">
        <button className="btn-primary flex-1" disabled={state === "saving"}>{state === "saved" ? "Saved ✓" : "Save"}</button>
        <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
      </div>
      {state !== "idle" && state !== "saving" && state !== "saved" && <p className="text-sm text-red-600">{state}</p>}
    </form>
  );
}
