"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { ArchiveIcon, ChevronRight, DownIcon, EditIcon, PlusIcon, UpIcon } from "./icons";

type Table = "units" | "chapters" | "topics";
type Item = { id: string; label: string; archived: boolean; colour?: string };

const NAME_FIELD: Record<Table, "name" | "title"> = { units: "name", chapters: "title", topics: "title" };
const PARENT_FIELD: Partial<Record<Table, "unit_id" | "chapter_id">> = { chapters: "unit_id", topics: "chapter_id" };

/**
 * A reorderable list for units, chapters or topics: add, rename, move up/down, archive/restore.
 * `items` must already be sorted by position.
 */
export function OrderedList({
  table,
  parentId,
  items,
  hrefBase,
  meta = {},
  noun,
}: {
  table: Table;
  parentId?: string;
  items: Item[];
  hrefBase?: string;
  meta?: Record<string, React.ReactNode>;
  noun: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [showArchived, setShowArchived] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [adding, setAdding] = useState("");
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();
  const nameField = NAME_FIELD[table];

  const active = items.filter((i) => !i.archived);
  const archived = items.filter((i) => i.archived);

  const run = (fn: () => PromiseLike<{ error: { message: string } | null }>) =>
    startTransition(async () => {
      setError(null);
      const { error } = await fn();
      if (error) setError(error.message);
      router.refresh();
    });

  async function move(index: number, dir: -1 | 1) {
    const order = [...active];
    const j = index + dir;
    if (j < 0 || j >= order.length) return;
    [order[index], order[j]] = [order[j], order[index]];
    // Renumber the whole visible list so positions stay dense and unique.
    run(async () => {
      const results = await Promise.all(
        order.map((it, pos) => supabase.from(table).update({ position: pos }).eq("id", it.id)),
      );
      return { error: results.find((r) => r.error)?.error ?? null };
    });
  }

  function add(e: React.FormEvent) {
    e.preventDefault();
    const label = adding.trim();
    if (!label) return;
    setAdding("");
    const parent = PARENT_FIELD[table];
    const row = { [nameField]: label, position: active.length, ...(parent ? { [parent]: parentId } : {}) };
    run(() => supabase.from(table).insert(row as never));
  }

  function rename(id: string) {
    const label = draft.trim();
    setEditing(null);
    if (label) run(() => supabase.from(table).update({ [nameField]: label } as never).eq("id", id));
  }

  const setArchived = (id: string, value: boolean) =>
    run(() =>
      supabase
        .from(table)
        .update({ archived_at: value ? new Date().toISOString() : null, ...(value ? {} : { position: active.length }) })
        .eq("id", id),
    );

  const row = (it: Item, index: number) => (
    <li key={it.id} className={`flex items-center gap-1 py-1 pr-1 pl-3 ${it.archived ? "opacity-60" : ""}`}>
      {editing === it.id ? (
        <form className="flex flex-1 gap-2 py-1" onSubmit={(e) => { e.preventDefault(); rename(it.id); }}>
          <input className="input" autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={() => rename(it.id)} aria-label={`Rename ${noun}`} />
        </form>
      ) : hrefBase && !it.archived ? (
        <Link href={`${hrefBase}${it.id}`} className="flex min-h-12 min-w-0 flex-1 items-center gap-3">
          {it.colour && <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: it.colour }} />}
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{it.label}</span>
            {meta[it.id] && <span className="block text-xs text-zinc-500">{meta[it.id]}</span>}
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-zinc-400" />
        </Link>
      ) : (
        <div className="flex min-h-12 min-w-0 flex-1 items-center gap-3">
          {it.colour && <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: it.colour }} />}
          <span className="min-w-0 flex-1">
            <span className="block truncate">{it.label}</span>
            {meta[it.id] && <span className="block text-xs text-zinc-500">{meta[it.id]}</span>}
          </span>
        </div>
      )}
      {editing !== it.id && (
        <div className="flex shrink-0 items-center">
          {!it.archived && (
            <>
              <button className="btn-icon" onClick={() => move(index, -1)} disabled={pending || index === 0} aria-label="Move up"><UpIcon /></button>
              <button className="btn-icon" onClick={() => move(index, 1)} disabled={pending || index === active.length - 1} aria-label="Move down"><DownIcon /></button>
              <button className="btn-icon" onClick={() => { setEditing(it.id); setDraft(it.label); }} aria-label="Rename"><EditIcon /></button>
            </>
          )}
          <button
            className="btn-icon"
            onClick={() => setArchived(it.id, !it.archived)}
            disabled={pending}
            aria-label={it.archived ? "Restore" : "Archive"}
            title={it.archived ? "Restore" : "Archive"}
          >
            {it.archived ? <span className="text-xs font-medium">Restore</span> : <ArchiveIcon />}
          </button>
        </div>
      )}
    </li>
  );

  return (
    <div>
      <ul className="card divide-y divide-zinc-100 p-0 dark:divide-zinc-800">
        {active.length === 0 && <li className="px-4 py-6 text-center text-sm text-zinc-500">No {noun}s yet.</li>}
        {active.map(row)}
      </ul>
      <form onSubmit={add} className="mt-3 flex gap-2">
        <input className="input" placeholder={`Add a ${noun}…`} value={adding} onChange={(e) => setAdding(e.target.value)} aria-label={`New ${noun} name`} />
        <button className="btn-primary shrink-0" disabled={pending || !adding.trim()} aria-label={`Add ${noun}`}><PlusIcon /></button>
      </form>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      {archived.length > 0 && (
        <div className="mt-3">
          <button className="text-sm text-zinc-500 underline-offset-2 hover:underline" onClick={() => setShowArchived(!showArchived)}>
            {showArchived ? "Hide" : "Show"} archived ({archived.length})
          </button>
          {showArchived && <ul className="card mt-2 divide-y divide-zinc-100 p-0 dark:divide-zinc-800">{archived.map(row)}</ul>}
        </div>
      )}
    </div>
  );
}
