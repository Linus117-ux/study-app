"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { fileBadge, formatBytes, safeName } from "@/lib/files";
import type { StudyFile } from "@/lib/types";
import { ChevronRight } from "./icons";

type Upload = { name: string; status: "uploading" | "done" | "error"; message?: string };

export function FileManager({
  unitId,
  chapterId,
  chapters,
  files,
  maxMb,
}: {
  unitId: string;
  chapterId?: string; // when set, uploads go to this chapter
  chapters: { id: string; title: string }[];
  files: StudyFile[];
  maxMb: number;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [target, setTarget] = useState(chapterId ?? "");
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [link, setLink] = useState({ url: "", name: "" });
  const [showLink, setShowLink] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();
  const chapterTitle = new Map(chapters.map((c) => [c.id, c.title]));

  async function uploadFiles(list: FileList | null) {
    if (!list?.length) return;
    const { data } = await supabase.auth.getUser();
    const uid = data.user?.id;
    if (!uid) return setError("Not signed in.");
    const items = Array.from(list);
    setUploads(items.map((f) => ({ name: f.name, status: "uploading" })));
    const set = (i: number, u: Partial<Upload>) => setUploads((prev) => prev.map((p, j) => (j === i ? { ...p, ...u } : p)));

    await Promise.all(
      items.map(async (file, i) => {
        if (file.size > maxMb * 1024 * 1024) {
          return set(i, { status: "error", message: `Over the ${maxMb} MB limit (${formatBytes(file.size)})` });
        }
        const path = `${uid}/${crypto.randomUUID()}/${safeName(file.name)}`;
        const up = await supabase.storage
          .from("study-files")
          .upload(path, file, { contentType: file.type || "application/octet-stream" });
        if (up.error) return set(i, { status: "error", message: up.error.message });
        const ins = await supabase.from("files").insert({
          unit_id: unitId,
          chapter_id: target || null,
          kind: "file",
          name: file.name,
          storage_path: path,
          mime_type: file.type || null,
          size_bytes: file.size,
        });
        if (ins.error) {
          await supabase.storage.from("study-files").remove([path]);
          return set(i, { status: "error", message: ins.error.message });
        }
        set(i, { status: "done" });
      }),
    );
    if (input.current) input.current.value = "";
    router.refresh();
    // The status lines are informational only; clear the successful ones after a moment.
    setTimeout(() => setUploads((prev) => prev.filter((p) => p.status === "error")), 5000);
  }

  function addLink(e: React.FormEvent) {
    e.preventDefault();
    let url = link.url.trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
    start(async () => {
      setError(null);
      const { error } = await supabase.from("files").insert({
        unit_id: unitId,
        chapter_id: target || null,
        kind: "link",
        name: link.name.trim() || url.replace(/^https?:\/\/(www\.)?/, ""),
        url,
      });
      if (error) return setError(error.message);
      setLink({ url: "", name: "" });
      setShowLink(false);
      router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      <div className="card space-y-3">
        {!chapterId && (
          <div>
            <label className="label" htmlFor="file-chapter">File under</label>
            <select id="file-chapter" className="input" value={target} onChange={(e) => setTarget(e.target.value)}>
              <option value="">Whole unit (no chapter)</option>
              {chapters.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </div>
        )}
        <div className="flex gap-2">
          <label className="btn-primary flex-1 cursor-pointer">
            Upload files
            <input ref={input} type="file" multiple className="sr-only" onChange={(e) => uploadFiles(e.target.files)} />
          </label>
          <button className="btn-secondary" onClick={() => setShowLink(!showLink)}>Add link</button>
        </div>
        <p className="text-xs text-zinc-500">Any file type, up to {maxMb} MB each (change in Settings).</p>
        {showLink && (
          <form onSubmit={addLink} className="space-y-2">
            <input className="input" type="url" inputMode="url" placeholder="https://youtube.com/…" value={link.url}
              onChange={(e) => setLink({ ...link, url: e.target.value })} aria-label="Link URL" required />
            <input className="input" placeholder="Name (optional)" value={link.name}
              onChange={(e) => setLink({ ...link, name: e.target.value })} aria-label="Link name" />
            <button className="btn-primary w-full" disabled={pending}>Save link</button>
          </form>
        )}
        {uploads.length > 0 && (
          <ul className="space-y-1 text-sm">
            {uploads.map((u, i) => (
              <li key={i} className="flex justify-between gap-2">
                <span className="truncate">{u.name}</span>
                <span className={u.status === "error" ? "text-red-600" : u.status === "done" ? "text-emerald-600" : "text-zinc-500"}>
                  {u.status === "uploading" ? "Uploading…" : u.status === "done" ? "✓ Saved — listed below" : u.message}
                </span>
              </li>
            ))}
          </ul>
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>

      <ul className="card divide-y divide-zinc-100 p-0 dark:divide-zinc-800">
        {files.length === 0 && <li className="px-4 py-6 text-center text-sm text-zinc-500">No files yet.</li>}
        {files.map((f) => (
          <li key={f.id}>
            <Link href={`/files/${f.id}`} className="flex items-center gap-3 px-4 py-3">
              <span className="w-11 shrink-0 rounded-md bg-zinc-100 py-1 text-center text-[10px] font-bold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                {fileBadge(f)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{f.name}</span>
                <span className="block truncate text-xs text-zinc-500">
                  {[!chapterId && (f.chapter_id ? chapterTitle.get(f.chapter_id) : "Whole unit"), formatBytes(f.size_bytes)]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-zinc-400" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
