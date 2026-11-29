"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { fmtTime, linkAt, parseTime, PERMISSIONS } from "@/lib/creator/util";

export type Source = {
  id: string; url: string; title: string | null; creator_name: string | null; platform: string | null; notes: string | null;
  credit_line: string | null; permission: (typeof PERMISSIONS)[number]; status: string; is_news: boolean; created_at: string;
  moments: { id: string; start_seconds: number; end_seconds: number | null; note: string | null }[];
};

/** One saved link: who to credit, permission status, timestamps of moments, and "make clip". */
export function SourceCard({ s }: { s: Source }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [d, setD] = useState({ title: s.title ?? "", creator_name: s.creator_name ?? "", credit_line: s.credit_line ?? "", permission: s.permission, notes: s.notes ?? "" });
  const [m, setM] = useState({ start: "", end: "", note: "" });
  const [err, setErr] = useState<string | null>(null);
  const supabase = createClient();
  const run = (fn: () => PromiseLike<{ error: { message: string } | null }>) =>
    start(async () => { const { error } = await fn(); if (error) setErr(error.message); router.refresh(); });

  const addMoment = (e: React.FormEvent) => {
    e.preventDefault();
    const st = parseTime(m.start), en = m.end ? parseTime(m.end) : null;
    if (st === null) return setErr("Use a time like 1:23 or 1:02:03");
    setErr(null);
    run(() => supabase.from("source_moments").insert({ source_id: s.id, start_seconds: st, end_seconds: en, note: m.note || null }));
    setM({ start: "", end: "", note: "" });
  };
  const makeClip = (moment?: Source["moments"][number]) =>
    run(async () => {
      const r = await supabase.from("clips").insert({
        source_id: s.id, moment_id: moment?.id ?? null, status: "found",
        title: moment?.note || d.title || s.url, type: s.is_news ? "news" : "other",
      });
      if (!r.error) await supabase.from("creator_sources").update({ status: "used" }).eq("id", s.id);
      return r;
    });
  const credit = d.credit_line || (d.creator_name ? `Credit: ${d.creator_name} — ${s.url}` : "");

  return (
    <li className="card space-y-2 p-3">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">
            {s.is_news && <span className="chip mr-1 bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-500/15 dark:text-fuchsia-300">News</span>}
            {d.title || s.url}
          </p>
          <p className="truncate text-xs text-zinc-500">{s.platform} · {d.creator_name || "creator?"} · permission: {d.permission.replace("_", " ")} · {s.moments.length} moments</p>
          {s.notes && <p className="text-xs text-zinc-500">{s.notes}</p>}
        </div>
        <a href={s.url} target="_blank" rel="noopener noreferrer" className="btn-ghost min-h-9 shrink-0 text-xs">Open</a>
        <button className="btn-ghost min-h-9 shrink-0 text-xs" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? "Close" : "Details"}</button>
      </div>
      {open && (
        <div className="space-y-3 border-t border-zinc-100 pt-3 dark:border-zinc-800">
          <div className="grid grid-cols-2 gap-2">
            <input className="input" placeholder="Title" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} aria-label="Title" />
            <input className="input" placeholder="Creator (to credit)" value={d.creator_name} onChange={(e) => setD({ ...d, creator_name: e.target.value })} aria-label="Creator" />
            <select className="input" value={d.permission} onChange={(e) => setD({ ...d, permission: e.target.value as Source["permission"] })} aria-label="Permission">
              {PERMISSIONS.map((p) => <option key={p} value={p}>Permission: {p.replace("_", " ")}</option>)}
            </select>
            <input className="input" placeholder="Credit line" value={d.credit_line} onChange={(e) => setD({ ...d, credit_line: e.target.value })} aria-label="Credit line" />
          </div>
          {credit && <p className="text-xs text-zinc-500">Credit line used in descriptions: “{credit}”</p>}
          <button className="btn-secondary w-full" disabled={pending}
            onClick={() => run(() => supabase.from("creator_sources").update({ ...d, credit_line: d.credit_line || null, title: d.title || null, creator_name: d.creator_name || null, notes: d.notes || null }).eq("id", s.id))}>
            Save details
          </button>
          <div>
            <p className="label">Moments to clip</p>
            <ul className="space-y-1 text-sm">
              {s.moments.map((mo) => (
                <li key={mo.id} className="flex items-center gap-2">
                  <a href={linkAt(s.url, mo.start_seconds)} target="_blank" rel="noopener noreferrer" className="font-mono text-xs text-indigo-600 dark:text-indigo-400">
                    {fmtTime(mo.start_seconds)}{mo.end_seconds !== null ? `–${fmtTime(mo.end_seconds)}` : ""}
                  </a>
                  <span className="min-w-0 flex-1 truncate">{mo.note}</span>
                  <button className="btn-ghost min-h-8 text-xs" disabled={pending} onClick={() => makeClip(mo)}>Make clip</button>
                </li>
              ))}
            </ul>
            <form onSubmit={addMoment} className="mt-2 flex gap-2">
              <input className="input w-20 shrink-0 font-mono" placeholder="1:23" value={m.start} onChange={(e) => setM({ ...m, start: e.target.value })} aria-label="Start time" />
              <input className="input w-20 shrink-0 font-mono" placeholder="end" value={m.end} onChange={(e) => setM({ ...m, end: e.target.value })} aria-label="End time" />
              <input className="input min-w-0" placeholder="What happens" value={m.note} onChange={(e) => setM({ ...m, note: e.target.value })} aria-label="Moment note" />
              <button className="btn-secondary shrink-0" disabled={pending}>Add</button>
            </form>
          </div>
          <div className="flex gap-2">
            <button className="btn-primary flex-1" disabled={pending} onClick={() => makeClip()}>Make clip from whole source</button>
            <button className="btn-ghost text-xs" disabled={pending} onClick={() => run(() => supabase.from("creator_sources").update({ status: "archived" }).eq("id", s.id))}>Archive</button>
          </div>
          {err && <p className="text-sm text-red-600">{err}</p>}
        </div>
      )}
    </li>
  );
}
