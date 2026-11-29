"use client";

import { useState } from "react";
import { Feynman } from "./Feynman";
import { Generator } from "./Generator";
import { NotesChat } from "./NotesChat";

const SECTIONS = [
  { key: "chat", label: "Ask notes" },
  { key: "explain", label: "Explain back" },
  { key: "generate", label: "From text" },
] as const;

export function ChapterAi({ chapterId, chapterTitle, topics }: { chapterId: string; chapterTitle: string; topics: string[] }) {
  const [section, setSection] = useState<(typeof SECTIONS)[number]["key"]>("chat");
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        {SECTIONS.map((s) => (
          <button key={s.key} onClick={() => setSection(s.key)}
            className={`chip px-3 py-1.5 text-sm ${section === s.key ? "bg-indigo-600 text-white" : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"}`}>
            {s.label}
          </button>
        ))}
      </div>
      <div className="card">
        {section === "chat" && <NotesChat chapterId={chapterId} />}
        {section === "explain" && <Feynman chapterId={chapterId} topics={topics} />}
        {section === "generate" && (
          <>
            <p className="mb-3 text-sm text-zinc-500">Paste notes to turn into cards and questions. For a file, open it from the Files tab instead.</p>
            <Generator chapters={[{ id: chapterId, title: chapterTitle }]} defaultChapterId={chapterId} allowPaste />
          </>
        )}
      </div>
      <p className="text-xs text-zinc-500">AI runs only when you tap. Results are saved so repeating a request costs nothing.</p>
    </div>
  );
}
