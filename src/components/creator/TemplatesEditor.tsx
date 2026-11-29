"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Template } from "./ClipEditor";

const KINDS = [
  { key: "title", label: "Title format", example: "GTA 6: {title} 🔥" },
  { key: "caption", label: "Caption style", example: "{title}\n\nFollow for daily GTA 6 news" },
  { key: "hashtags", label: "Hashtag set", example: "#GTA6 #GTAVI #Rockstar #gaming #shorts" },
  { key: "description", label: "Description (with credit)", example: "{title}\n\n{credit}\n\nClip used for commentary and news reporting." },
] as const;

export function TemplatesEditor({ templates }: { templates: Template[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [d, setD] = useState({ kind: "title", name: "", body: "" });
  const supabase = createClient();
  return (
    <div className="space-y-4">
      <form
        className="card space-y-2"
        onSubmit={(e) => { e.preventDefault(); start(async () => { await supabase.from("creator_templates").insert(d); setD({ ...d, name: "", body: "" }); router.refresh(); }); }}
      >
        <div className="grid grid-cols-2 gap-2">
          <select className="input" value={d.kind} onChange={(e) => setD({ ...d, kind: e.target.value })} aria-label="Template kind">
            {KINDS.map((k) => <option key={k.key} value={k.key}>{k.label}</option>)}
          </select>
          <input className="input" placeholder="Name" required value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} aria-label="Template name" />
        </div>
        <textarea className="input" rows={3} required placeholder={KINDS.find((k) => k.key === d.kind)?.example} value={d.body} onChange={(e) => setD({ ...d, body: e.target.value })} aria-label="Template text" />
        <p className="text-xs text-zinc-500">Placeholders: {"{title} {creator} {credit} {source} {type} {date}"}</p>
        <button className="btn-primary w-full" disabled={pending}>Add template</button>
      </form>
      {KINDS.map((k) => {
        const list = templates.filter((t) => t.kind === k.key);
        if (!list.length) return null;
        return (
          <section key={k.key}>
            <h2 className="mb-2 text-sm font-semibold text-zinc-500">{k.label}</h2>
            <ul className="space-y-2">
              {list.map((t) => (
                <li key={t.id} className="card flex gap-2 p-3 text-sm">
                  <div className="min-w-0 flex-1"><p className="font-medium">{t.name}</p><p className="whitespace-pre-wrap text-zinc-500">{t.body}</p></div>
                  <button className="btn-icon text-xs text-red-600" disabled={pending} onClick={() => start(async () => { await supabase.from("creator_templates").delete().eq("id", t.id); router.refresh(); })}>Del</button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
