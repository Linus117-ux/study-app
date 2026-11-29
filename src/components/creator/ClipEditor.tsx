"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { CLIP_STATUSES, CLIP_TYPES, fillTemplate, PLATFORMS } from "@/lib/creator/util";
import type { Json } from "@/lib/database.types";

export type Clip = {
  id: string; title: string; type: (typeof CLIP_TYPES)[number]; status: (typeof CLIP_STATUSES)[number];
  caption: string | null; hashtags: string | null; description: string | null; scheduled_at: string | null;
  platforms: Record<string, { url?: string; posted_at?: string }>; youtube_video_id: string | null; posted_at: string | null;
  source: { url: string; creator_name: string | null; credit_line: string | null; permission: string } | null;
};
export type Template = { id: string; kind: string; name: string; body: string };

const toLocal = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16) : "");

/** Edit a clip: metadata, templates (with credit line), schedule and per-platform posting. */
export function ClipEditor({ clip, templates, onClose }: { clip: Clip; templates: Template[]; onClose: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [d, setD] = useState({
    title: clip.title, type: clip.type, status: clip.status, caption: clip.caption ?? "", hashtags: clip.hashtags ?? "",
    description: clip.description ?? "", scheduled: toLocal(clip.scheduled_at), youtube_video_id: clip.youtube_video_id ?? "",
  });
  const [platforms, setPlatforms] = useState(clip.platforms ?? {});
  const vars = {
    title: d.title, creator: clip.source?.creator_name, source: clip.source?.url, type: d.type,
    credit: clip.source?.credit_line || (clip.source?.creator_name ? `Credit: ${clip.source.creator_name} — ${clip.source.url}` : clip.source?.url ?? ""),
    date: new Date().toLocaleDateString(),
  };
  const apply = (kind: "title" | "caption" | "hashtags" | "description", id: string) => {
    const t = templates.find((x) => x.id === id);
    if (t) setD({ ...d, [kind]: fillTemplate(t.body, vars) });
  };
  const togglePosted = (key: string) =>
    setPlatforms((p) => ({ ...p, [key]: p[key]?.posted_at ? { ...p[key], posted_at: undefined } : { ...p[key], posted_at: new Date().toISOString() } }));

  function save() {
    start(async () => {
      const anyPosted = Object.values(platforms).some((p) => p?.posted_at);
      const status = anyPosted ? "posted" : d.status;
      await createClient().from("clips").update({
        title: d.title, type: d.type, status, caption: d.caption || null, hashtags: d.hashtags || null, description: d.description || null,
        scheduled_at: d.scheduled ? new Date(d.scheduled).toISOString() : null, youtube_video_id: d.youtube_video_id || null,
        platforms: platforms as NonNullable<Json>, posted_at: anyPosted ? clip.posted_at ?? new Date().toISOString() : null,
      }).eq("id", clip.id);
      router.refresh();
      onClose();
    });
  }

  const area = (k: "caption" | "hashtags" | "description", label: string, rows = 2) => (
    <div>
      <div className="flex items-center justify-between">
        <label className="label" htmlFor={`clip-${k}`}>{label}</label>
        {templates.some((t) => t.kind === k) && (
          <select className="mb-1 text-xs text-indigo-600 dark:bg-zinc-900" defaultValue="" onChange={(e) => apply(k, e.target.value)} aria-label={`${label} template`}>
            <option value="" disabled>Use template…</option>
            {templates.filter((t) => t.kind === k).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        )}
      </div>
      <textarea id={`clip-${k}`} className="input" rows={rows} value={d[k]} onChange={(e) => setD({ ...d, [k]: e.target.value })} />
    </div>
  );

  return (
    <div className="card space-y-3 border-indigo-300 dark:border-indigo-700">
      <div>
        <div className="flex items-center justify-between">
          <label className="label" htmlFor="clip-title">Title</label>
          {templates.some((t) => t.kind === "title") && (
            <select className="mb-1 text-xs text-indigo-600 dark:bg-zinc-900" defaultValue="" onChange={(e) => apply("title", e.target.value)} aria-label="Title template">
              <option value="" disabled>Use template…</option>
              {templates.filter((t) => t.kind === "title").map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          )}
        </div>
        <input id="clip-title" className="input" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <select className="input" value={d.type} onChange={(e) => setD({ ...d, type: e.target.value as Clip["type"] })} aria-label="Clip type">
          {CLIP_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="input" value={d.status} onChange={(e) => setD({ ...d, status: e.target.value as Clip["status"] })} aria-label="Stage">
          {CLIP_STATUSES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      {clip.source && (
        <p className="text-xs text-zinc-500">
          Source: <a className="underline" href={clip.source.url} target="_blank" rel="noopener noreferrer">{clip.source.creator_name ?? clip.source.url}</a> · permission {clip.source.permission.replace("_", " ")}
          {clip.source.permission === "unknown" && " — consider asking before posting"}
        </p>
      )}
      {area("caption", "Caption")}
      {area("hashtags", "Hashtags", 1)}
      {area("description", "Description (include the credit line)", 3)}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="label" htmlFor="clip-when">Scheduled for</label>
          <input id="clip-when" className="input" type="datetime-local" value={d.scheduled} onChange={(e) => setD({ ...d, scheduled: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="clip-yt">YouTube video ID</label>
          <input id="clip-yt" className="input font-mono" placeholder="after posting" value={d.youtube_video_id} onChange={(e) => setD({ ...d, youtube_video_id: e.target.value })} />
        </div>
      </div>
      <div>
        <p className="label">Posted on</p>
        <div className="space-y-2">
          {PLATFORMS.map((p) => (
            <div key={p.key} className="flex items-center gap-2">
              <label className="flex w-40 shrink-0 items-center gap-2 text-sm">
                <input type="checkbox" className="h-5 w-5 accent-indigo-600" checked={!!platforms[p.key]?.posted_at} onChange={() => togglePosted(p.key)} /> {p.label}
              </label>
              <input className="input min-w-0 text-xs" placeholder="Link (optional)" value={platforms[p.key]?.url ?? ""} onChange={(e) => setPlatforms({ ...platforms, [p.key]: { ...platforms[p.key], url: e.target.value } })} aria-label={`${p.label} link`} />
            </div>
          ))}
        </div>
      </div>
      <div className="flex gap-2">
        <button className="btn-primary flex-1" disabled={pending} onClick={save}>Save clip</button>
        <button className="btn-ghost" onClick={onClose}>Cancel</button>
        <button className="btn-ghost text-red-600" disabled={pending} onClick={() => { if (confirm("Delete this clip?")) start(async () => { await createClient().from("clips").delete().eq("id", clip.id); router.refresh(); onClose(); }); }}>Delete</button>
      </div>
    </div>
  );
}
