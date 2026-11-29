"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { CHAPTER_STATUSES, type ChapterStatus } from "@/lib/types";

export const STATUS_STYLES: Record<ChapterStatus, string> = {
  not_started: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
  learning: "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
  revising: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  mastered: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
};

export function StatusSelect({ chapterId, status, locked }: { chapterId: string; status: ChapterStatus; locked: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <select
      aria-label="Chapter status"
      className={`chip cursor-pointer appearance-none border-0 py-1 pr-2 text-center outline-none ${STATUS_STYLES[status]} ${pending ? "opacity-50" : ""}`}
      value={locked ? status : "auto"}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) =>
        start(async () => {
          const supabase = createClient();
          if (e.target.value === "auto") {
            await supabase.from("chapters").update({ status_locked: false }).eq("id", chapterId);
            await supabase.rpc("refresh_chapter_status", { ch: chapterId });
          } else {
            await supabase.from("chapters").update({ status: e.target.value as ChapterStatus, status_locked: true }).eq("id", chapterId);
          }
          router.refresh();
        })
      }
    >
      <option value="auto">{`Auto: ${CHAPTER_STATUSES.find((s) => s.value === status)?.label}`}</option>
      {CHAPTER_STATUSES.map((s) => (
        <option key={s.value} value={s.value}>{s.label}</option>
      ))}
    </select>
  );
}
