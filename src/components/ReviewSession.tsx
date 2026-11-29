"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { cardToRow, intervalLabel, Rating, rowToCard, scheduler, type Grade } from "@/lib/fsrs";
import { getLocalCards, refreshLocalCards, saveReviewLocally, syncPending, pendingCount, type LocalCard } from "@/lib/offline";
import { MathText } from "./MathText";

const BUTTONS: { grade: Grade; label: string; className: string }[] = [
  { grade: Rating.Again, label: "Again", className: "bg-red-600 hover:bg-red-500" },
  { grade: Rating.Hard, label: "Hard", className: "bg-amber-600 hover:bg-amber-500" },
  { grade: Rating.Good, label: "Good", className: "bg-emerald-600 hover:bg-emerald-500" },
  { grade: Rating.Easy, label: "Easy", className: "bg-sky-600 hover:bg-sky-500" },
];

export function ReviewSession() {
  const chapterFilter = useSearchParams().get("chapter");
  const [cards, setCards] = useState<LocalCard[] | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [revealed, setRevealed] = useState(false);
  const [reviewed, setReviewed] = useState(0);
  const [status, setStatus] = useState<"syncing" | "synced" | "offline">("syncing");
  const [unsynced, setUnsynced] = useState(0);

  const loadLocal = useCallback(async () => {
    setCards(await getLocalCards());
    setUnsynced(await pendingCount());
  }, []);

  const sync = useCallback(async () => {
    if (!navigator.onLine) return setStatus("offline");
    setStatus("syncing");
    try {
      await syncPending();
      await refreshLocalCards();
      setStatus("synced");
    } catch {
      setStatus("offline");
    }
    await loadLocal();
  }, [loadLocal]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial load from IndexedDB, then the network
    loadLocal().then(sync);
    const tick = setInterval(() => setNow(Date.now()), 15_000);
    window.addEventListener("online", sync);
    window.addEventListener("offline", () => setStatus("offline"));
    return () => {
      clearInterval(tick);
      window.removeEventListener("online", sync);
    };
  }, [loadLocal, sync]);

  const queue = useMemo(
    () =>
      (cards ?? [])
        .filter((c) => (!chapterFilter || c.chapter_id === chapterFilter) && new Date(c.due).getTime() <= now)
        .sort((a, b) => a.due.localeCompare(b.due)),
    [cards, chapterFilter, now],
  );
  const current = queue[0];

  const preview = useMemo(() => {
    if (!current || !revealed) return null;
    return scheduler.repeat(rowToCard(current), new Date());
  }, [current, revealed]);

  async function rate(grade: Grade) {
    if (!current) return;
    const at = new Date();
    const { card, log } = scheduler.next(rowToCard(current), at, grade);
    const updated: LocalCard = { ...current, ...cardToRow(card) };
    await saveReviewLocally(updated, {
      id: crypto.randomUUID(),
      flashcard_id: current.id,
      card: cardToRow(card),
      log: {
        rating: log.rating,
        state: log.state,
        due: log.due.toISOString(),
        stability: log.stability,
        difficulty: log.difficulty,
        elapsed_days: log.elapsed_days,
        last_elapsed_days: log.last_elapsed_days,
        scheduled_days: log.scheduled_days,
        learning_steps: log.learning_steps,
        reviewed_at: at.toISOString(),
      },
    });
    setCards((cs) => cs!.map((c) => (c.id === updated.id ? updated : c)));
    setRevealed(false);
    setReviewed((n) => n + 1);
    setNow(Date.now());
    if (navigator.onLine) {
      syncPending()
        .then(() => setStatus("synced"))
        .catch(() => setStatus("offline"))
        .finally(() => pendingCount().then(setUnsynced));
    } else {
      setStatus("offline");
      setUnsynced((n) => n + 1);
    }
  }

  // Keyboard shortcuts on laptop: space = show answer, 1-4 = rate
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && ["INPUT", "TEXTAREA"].includes(e.target.tagName)) return;
      if (!revealed && (e.key === " " || e.key === "Enter")) {
        e.preventDefault();
        setRevealed(true);
      } else if (revealed && ["1", "2", "3", "4"].includes(e.key)) {
        rate(Number(e.key) as Grade);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const statusLine = (
    <p className="mb-3 flex items-center justify-between text-xs text-zinc-500">
      <span>
        {status === "offline" ? "Offline — reviews are saved on this device" : status === "syncing" ? "Syncing…" : "Synced"}
        {unsynced > 0 && ` · ${unsynced} to upload`}
      </span>
      <span>{reviewed > 0 && `${reviewed} reviewed`}{current && ` · ${queue.length} left`}</span>
    </p>
  );

  if (cards === null) return <p className="text-sm text-zinc-500">Loading cards…</p>;

  if (!current) {
    const upcoming = (cards ?? [])
      .filter((c) => !chapterFilter || c.chapter_id === chapterFilter)
      .map((c) => new Date(c.due).getTime())
      .sort((a, b) => a - b)[0];
    return (
      <>
        {statusLine}
        <div className="card py-10 text-center">
          <p className="text-2xl font-bold">{cards.length === 0 ? "No flashcards yet" : "All caught up"}</p>
          <p className="mt-2 text-sm text-zinc-500">
            {cards.length === 0
              ? status === "syncing"
                ? "Fetching your cards…"
                : "Add cards from any chapter."
              : upcoming
                ? `Next card due ${new Date(upcoming).toLocaleString(undefined, { weekday: "short", hour: "2-digit", minute: "2-digit" })}`
                : ""}
          </p>
          <div className="mt-5 flex justify-center gap-2">
            {chapterFilter && <Link href="/review" className="btn-secondary">All units</Link>}
            <Link href={cards.length ? "/mistakes" : "/units"} className="btn-primary">
              {cards.length ? "Practise mistakes" : "Go to units"}
            </Link>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      {statusLine}
      <div className="card flex min-h-[45vh] flex-col">
        <p className="flex items-center gap-1.5 text-xs text-zinc-500">
          <span className="h-2 w-2 rounded-full" style={{ background: current.unit_colour }} />
          {current.unit_name} · {current.chapter_title}
          {current.state === 0 && <span className="chip ml-auto bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">New</span>}
        </p>
        <MathText text={current.front} className="mt-4 text-lg font-medium" />
        {revealed && (
          <>
            <hr className="my-4 border-zinc-200 dark:border-zinc-800" />
            <MathText text={current.back} className="text-base" />
          </>
        )}
      </div>

      <div className="sticky bottom-20 mt-4">
        {!revealed ? (
          <button className="btn-primary min-h-14 w-full text-base" onClick={() => setRevealed(true)}>Show answer</button>
        ) : (
          <div className="grid grid-cols-4 gap-2">
            {BUTTONS.map((b) => (
              <button key={b.grade} className={`btn min-h-14 flex-col gap-0 px-1 text-white ${b.className}`} onClick={() => rate(b.grade)}>
                <span>{b.label}</span>
                {preview && <span className="text-[11px] opacity-80">{intervalLabel(new Date(), preview[b.grade].card.due)}</span>}
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
