"use client";

import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import { createClient } from "@/lib/supabase/client";
import type { FsrsFields } from "./fsrs";

/** A flashcard as kept on the device for offline review. */
export type LocalCard = FsrsFields & {
  id: string;
  front: string;
  back: string;
  chapter_id: string;
  chapter_title: string;
  unit_name: string;
  unit_colour: string;
};

export type PendingReview = {
  id: string; // review log id, generated on device
  flashcard_id: string;
  card: FsrsFields;
  log: {
    rating: number;
    state: number;
    due: string;
    stability: number;
    difficulty: number;
    elapsed_days: number;
    last_elapsed_days: number;
    scheduled_days: number;
    learning_steps: number;
    reviewed_at: string;
  };
};

export type PendingSession = {
  id: string;
  unit_id: string | null;
  chapter_id: string | null;
  mode: string;
  focus_minutes: number;
  started_at: string;
  ended_at: string;
  plan_item_id?: string | null;
};

interface StudyDB extends DBSchema {
  cards: { key: string; value: LocalCard };
  pendingReviews: { key: string; value: PendingReview };
  pendingSessions: { key: string; value: PendingSession };
  meta: { key: string; value: { key: string; value: string } };
}

let dbPromise: Promise<IDBPDatabase<StudyDB>> | undefined;
export function db() {
  dbPromise ??= openDB<StudyDB>("study-app", 1, {
    upgrade(d) {
      d.createObjectStore("cards", { keyPath: "id" });
      d.createObjectStore("pendingReviews", { keyPath: "id" });
      d.createObjectStore("pendingSessions", { keyPath: "id" });
      d.createObjectStore("meta", { keyPath: "key" });
    },
  });
  return dbPromise;
}

export async function getLocalCards(): Promise<LocalCard[]> {
  return (await db()).getAll("cards");
}

export async function getLastCardSync(): Promise<string | null> {
  return (await (await db()).get("meta", "cardsSyncedAt"))?.value ?? null;
}

/** Save a review locally (card state + log) and queue it for upload. */
export async function saveReviewLocally(card: LocalCard, pending: PendingReview) {
  const d = await db();
  const tx = d.transaction(["cards", "pendingReviews"], "readwrite");
  await Promise.all([tx.objectStore("cards").put(card), tx.objectStore("pendingReviews").put(pending), tx.done]);
}

export async function queueSession(s: PendingSession) {
  await (await db()).put("pendingSessions", s);
}

export async function pendingCount(): Promise<number> {
  const d = await db();
  return (await d.count("pendingReviews")) + (await d.count("pendingSessions"));
}

let syncing: Promise<void> | null = null;

/** Upload queued reviews and study sessions. Safe to call repeatedly. */
export function syncPending(): Promise<void> {
  syncing ??= (async () => {
    try {
      const supabase = createClient();
      const d = await db();

      const reviews = (await d.getAll("pendingReviews")).sort((a, b) =>
        a.log.reviewed_at.localeCompare(b.log.reviewed_at),
      );
      for (const r of reviews) {
        // Log first (idempotent on id), then card state if this review is newer than the server's.
        const { error: logErr } = await supabase
          .from("review_logs")
          .upsert({ id: r.id, flashcard_id: r.flashcard_id, ...r.log }, { onConflict: "id", ignoreDuplicates: true });
        if (logErr && !isGone(logErr)) throw logErr;
        if (!logErr) {
          const { error } = await supabase
            .from("flashcards")
            .update(r.card)
            .eq("id", r.flashcard_id)
            .or(`last_review.is.null,last_review.lt.${r.log.reviewed_at}`);
          if (error) throw error;
        }
        await d.delete("pendingReviews", r.id);
      }

      for (const s of await d.getAll("pendingSessions")) {
        const { error } = await supabase.from("study_sessions").upsert(s, { onConflict: "id", ignoreDuplicates: true });
        if (error) throw error;
        await d.delete("pendingSessions", s.id);
      }
    } finally {
      syncing = null;
    }
  })();
  return syncing;
}

// The card was deleted on the server (foreign key violation): drop the queued review.
const isGone = (e: { code?: string }) => e.code === "23503";

/** Download every active flashcard into IndexedDB (keeps local state for cards with unsynced reviews). */
export async function refreshLocalCards(): Promise<void> {
  const supabase = createClient();
  const all: LocalCard[] = [];
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from("flashcards")
      .select(
        "id, front, back, chapter_id, due, stability, difficulty, elapsed_days, scheduled_days, learning_steps, reps, lapses, state, last_review, chapters!inner(title, archived_at, units!inner(name, colour, archived_at))",
      )
      .is("archived_at", null)
      .is("chapters.archived_at", null)
      .is("chapters.units.archived_at", null)
      .order("id")
      .range(from, from + pageSize - 1);
    if (error) throw error;
    for (const { chapters, ...c } of data) {
      all.push({
        ...c,
        chapter_title: chapters.title,
        unit_name: chapters.units.name,
        unit_colour: chapters.units.colour,
      });
    }
    if (data.length < pageSize) break;
  }

  const d = await db();
  const pendingIds = new Set((await d.getAll("pendingReviews")).map((r) => r.flashcard_id));
  const tx = d.transaction(["cards", "meta"], "readwrite");
  const store = tx.objectStore("cards");
  const local = new Map((await store.getAll()).map((c) => [c.id, c]));
  await store.clear();
  for (const c of all) await store.put(pendingIds.has(c.id) && local.has(c.id) ? local.get(c.id)! : c);
  await tx.objectStore("meta").put({ key: "cardsSyncedAt", value: new Date().toISOString() });
  await tx.done;
}
