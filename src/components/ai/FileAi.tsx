"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { aiPost } from "@/lib/ai/client";
import { timestamp } from "@/lib/ai/time";
import { Generator } from "./Generator";

type Segment = { start: number; end: number; text: string };

/** On a file's page: read its text (OCR/transcribe), show it, and generate study material from it. */
export function FileAi({
  fileId,
  extracted,
  source,
  summary,
  segments,
  chapters,
  chapterId,
  mediaId,
}: {
  fileId: string;
  extracted: string | null;
  source: string | null;
  summary: string | null;
  segments: Segment[] | null;
  chapters: { id: string; title: string }[];
  chapterId: string | null;
  mediaId?: string; // id of the <audio>/<video> element to seek
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function extract() {
    setBusy(true);
    setError(null);
    try {
      await aiPost("/api/ai/extract", { fileId });
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const seek = (t: number) => {
    const el = mediaId ? (document.getElementById(mediaId) as HTMLMediaElement | null) : null;
    if (el) {
      el.currentTime = t;
      el.play().catch(() => {});
    }
  };

  return (
    <section className="space-y-4">
      <div className="card space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-sm font-medium">Text from this file</p>
            <p className="text-xs text-zinc-500">
              {extracted
                ? `${source === "transcript" ? "Transcript" : source === "ocr" ? "Read by AI (OCR)" : "Extracted"} · ${extracted.length.toLocaleString()} characters · searchable`
                : "Not read yet. Reading makes it searchable and usable by the AI tutor."}
            </p>
          </div>
          <button className="btn-secondary shrink-0" disabled={busy} onClick={extract}>
            {busy ? "Reading…" : extracted ? "Re-read" : "Extract text"}
          </button>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        {summary && (
          <div className="rounded-xl bg-indigo-50 p-3 text-sm whitespace-pre-wrap dark:bg-indigo-500/10">
            <p className="label">Lecture summary</p>
            {summary}
          </div>
        )}
        {segments && segments.length > 0 && <SpeechStats segments={segments} />}
        {segments && segments.length > 0 ? (
          <details>
            <summary className="cursor-pointer text-sm text-indigo-600 dark:text-indigo-400">Transcript with timestamps</summary>
            <ul className="mt-2 max-h-80 space-y-1 overflow-y-auto text-sm">
              {segments.map((s, i) => (
                <li key={i} className="flex gap-2">
                  <button className="shrink-0 font-mono text-xs text-indigo-600 tabular-nums dark:text-indigo-400" onClick={() => seek(s.start)}>
                    {timestamp(s.start)}
                  </button>
                  <span>{s.text}</span>
                </li>
              ))}
            </ul>
          </details>
        ) : (
          extracted && (
            <details>
              <summary className="cursor-pointer text-sm text-indigo-600 dark:text-indigo-400">Show text</summary>
              <pre className="mt-2 max-h-80 overflow-auto text-xs whitespace-pre-wrap">{extracted}</pre>
            </details>
          )
        )}
      </div>

      <div className="card space-y-3">
        <p className="text-sm font-medium">Make flashcards &amp; questions from this file</p>
        <Generator chapters={chapters} defaultChapterId={chapterId ?? undefined} fileId={fileId} />
      </div>
    </section>
  );
}

const FILLERS = ["um", "uh", "erm", "like", "you know", "basically", "actually", "so yeah"];

/** Words per minute and filler words, for speech practice recordings. */
function SpeechStats({ segments }: { segments: Segment[] }) {
  const text = segments.map((s) => s.text).join(" ").toLowerCase();
  const words = text.split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(segments.at(-1)!.end - segments[0].start, 1) / 60;
  const wpm = Math.round(words / minutes);
  const fillers = FILLERS.map((f) => ({ f, n: (text.match(new RegExp(`\\b${f}\\b`, "g")) ?? []).length })).filter((x) => x.n > 0);
  return (
    <div className="grid grid-cols-3 gap-2 text-center text-sm">
      <div className="rounded-xl bg-zinc-50 p-2 dark:bg-zinc-950"><p className="text-lg font-bold">{wpm}</p><p className="text-xs text-zinc-500">words/min {wpm > 170 ? "(fast)" : wpm < 110 ? "(slow)" : "(good)"}</p></div>
      <div className="rounded-xl bg-zinc-50 p-2 dark:bg-zinc-950"><p className="text-lg font-bold">{words}</p><p className="text-xs text-zinc-500">words</p></div>
      <div className="rounded-xl bg-zinc-50 p-2 dark:bg-zinc-950"><p className="text-lg font-bold">{fillers.reduce((s, x) => s + x.n, 0)}</p><p className="text-xs text-zinc-500">fillers{fillers.length ? `: ${fillers.map((x) => `${x.f} ×${x.n}`).join(", ")}` : ""}</p></div>
    </div>
  );
}
