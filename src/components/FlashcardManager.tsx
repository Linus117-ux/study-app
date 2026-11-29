"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Flashcard } from "@/lib/types";
import { MathText } from "./MathText";
import { ArchiveIcon, EditIcon } from "./icons";

type Draft = { front: string; back: string };

export function FlashcardManager({ chapterId, unitId, cards, dueCount }: { chapterId: string; unitId: string; cards: Flashcard[]; dueCount: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>({ front: "", back: "" });
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  const run = (fn: () => PromiseLike<{ error: { message: string } | null }>, after?: () => void) =>
    start(async () => {
      setError(null);
      const { error } = await fn();
      if (error) return setError(error.message);
      after?.();
      router.refresh();
    });

  function save(e: React.FormEvent, addAnother = false) {
    e.preventDefault();
    const front = draft.front.trim();
    const back = draft.back.trim();
    if (!front || !back) return;
    if (editing === "new") {
      // Clear straight away so the next card can be typed while this one saves.
      setDraft({ front: "", back: "" });
      if (!addAnother) setEditing(null);
      start(async () => {
        setError(null);
        const { error } = await supabase.from("flashcards").insert({ chapter_id: chapterId, front, back });
        if (error) {
          setEditing("new");
          setDraft({ front, back });
          return setError(error.message);
        }
        router.refresh();
      });
    } else if (editing) {
      run(() => supabase.from("flashcards").update({ front, back }).eq("id", editing), () => setEditing(null));
    }
  }

  const form = (
    <form onSubmit={(e) => save(e)} className="card space-y-3">
      <div>
        <label className="label" htmlFor="card-front">Front (question)</label>
        <textarea id="card-front" className="input min-h-20" value={draft.front} onChange={(e) => setDraft({ ...draft, front: e.target.value })} required autoFocus />
      </div>
      <div>
        <label className="label" htmlFor="card-back">Back (answer)</label>
        <textarea id="card-back" className="input min-h-20" value={draft.back} onChange={(e) => setDraft({ ...draft, back: e.target.value })} required />
      </div>
      <p className="text-xs text-zinc-500">Maths: $x^2$ inline, $$\int f(x)\,dx$$ on its own line.</p>
      {(draft.front.includes("$") || draft.back.includes("$")) && (
        <div className="rounded-xl bg-zinc-50 p-3 text-sm dark:bg-zinc-950">
          <MathText text={draft.front} />
          <hr className="my-2 border-zinc-200 dark:border-zinc-800" />
          <MathText text={draft.back} />
        </div>
      )}
      <div className="flex gap-2">
        <button className="btn-primary flex-1" disabled={pending}>Save</button>
        {editing === "new" && (
          <button type="button" className="btn-secondary" disabled={pending} onClick={(e) => save(e, true)}>Save + next</button>
        )}
        <button type="button" className="btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </form>
  );

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Link href={`/review?chapter=${chapterId}`} className={`btn-primary flex-1 ${dueCount ? "" : "pointer-events-none opacity-50"}`} aria-disabled={!dueCount}>
          Review {dueCount} due
        </Link>
        <button className="btn-secondary" onClick={() => { setEditing("new"); setDraft({ front: "", back: "" }); }}>New card</button>
      </div>
      <Link href={`/import?chapter=${chapterId}&unit=${unitId}`} className="block text-center text-sm text-indigo-600 dark:text-indigo-400">Import flashcards &amp; questions from an AI chat →</Link>
      {editing === "new" && form}
      <ul className="space-y-2">
        {cards.length === 0 && editing !== "new" && <li className="card text-center text-sm text-zinc-500">No flashcards yet.</li>}
        {cards.map((c) =>
          editing === c.id ? (
            <li key={c.id}>{form}</li>
          ) : (
            <li key={c.id} className="card flex gap-2 p-3">
              <div className="min-w-0 flex-1 text-sm">
                <MathText text={c.front} className="font-medium" />
                <MathText text={c.back} className="mt-1 text-zinc-500" />
                <p className="mt-1 text-xs text-zinc-400">
                  {c.reps === 0 ? "New" : `Due ${new Date(c.due).toLocaleDateString(undefined, { day: "numeric", month: "short" })}`}
                </p>
              </div>
              <div className="flex shrink-0 flex-col">
                <button className="btn-icon" aria-label="Edit card" onClick={() => { setEditing(c.id); setDraft({ front: c.front, back: c.back }); }}><EditIcon /></button>
                <button className="btn-icon" aria-label="Archive card" disabled={pending}
                  onClick={() => run(() => supabase.from("flashcards").update({ archived_at: new Date().toISOString() }).eq("id", c.id))}>
                  <ArchiveIcon />
                </button>
              </div>
            </li>
          ),
        )}
      </ul>
    </div>
  );
}
