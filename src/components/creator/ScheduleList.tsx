"use client";

import { useState } from "react";
import { PLATFORMS } from "@/lib/creator/util";
import { ClipEditor, type Clip, type Template } from "./ClipEditor";

/** One posting schedule for Shorts, TikTok and Reels. */
export function ScheduleList({ clips, templates }: { clips: Clip[]; templates: Template[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const scheduled = clips.filter((c) => c.scheduled_at && c.status !== "posted").sort((a, b) => a.scheduled_at!.localeCompare(b.scheduled_at!));
  const ready = clips.filter((c) => !c.scheduled_at && (c.status === "captioned" || c.status === "edited"));
  const posted = clips.filter((c) => c.status === "posted").sort((a, b) => (b.posted_at ?? "").localeCompare(a.posted_at ?? "")).slice(0, 15);
  const row = (c: Clip) =>
    editing === c.id ? (
      <li key={c.id}><ClipEditor clip={c} templates={templates} onClose={() => setEditing(null)} /></li>
    ) : (
      <li key={c.id}>
        <button className="card block w-full p-3 text-left" onClick={() => setEditing(c.id)}>
          <p className="text-sm font-medium">{c.title}</p>
          <p className="text-xs text-zinc-500">
            {c.scheduled_at ? new Date(c.scheduled_at).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : c.status}
            {" · "}
            {PLATFORMS.map((p) => `${p.label.split(" ").at(-1)} ${c.platforms[p.key]?.posted_at ? "✓" : "–"}`).join(" · ")}
          </p>
        </button>
      </li>
    );
  return (
    <div className="space-y-5">
      <section>
        <h2 className="mb-2 text-sm font-semibold text-zinc-500">Scheduled</h2>
        <ul className="space-y-2">{scheduled.length ? scheduled.map(row) : <li className="card text-center text-sm text-zinc-500">Nothing scheduled.</li>}</ul>
      </section>
      {ready.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-semibold text-zinc-500">Ready to schedule</h2>
          <ul className="space-y-2">{ready.map(row)}</ul>
        </section>
      )}
      <section>
        <h2 className="mb-2 text-sm font-semibold text-zinc-500">Recently posted</h2>
        <ul className="space-y-2">{posted.length ? posted.map(row) : <li className="card text-center text-sm text-zinc-500">No posts yet.</li>}</ul>
      </section>
    </div>
  );
}
