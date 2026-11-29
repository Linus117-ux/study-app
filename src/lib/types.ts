import type { Database } from "./database.types";

type T = Database["public"]["Tables"];
export type Unit = T["units"]["Row"];
export type UnitCat = T["unit_cats"]["Row"];
export type Chapter = T["chapters"]["Row"];
export type Topic = T["topics"]["Row"];
export type StudyFile = T["files"]["Row"];
export type Flashcard = T["flashcards"]["Row"];
export type Question = T["questions"]["Row"];
export type Mistake = T["mistakes"]["Row"];
export type Settings = T["settings"]["Row"];
export type ChapterStatus = Database["public"]["Enums"]["chapter_status"];

export const CHAPTER_STATUSES: { value: ChapterStatus; label: string }[] = [
  { value: "not_started", label: "Not started" },
  { value: "learning", label: "Learning" },
  { value: "revising", label: "Revising" },
  { value: "mastered", label: "Mastered" },
];

export const statusLabel = (s: ChapterStatus) =>
  CHAPTER_STATUSES.find((x) => x.value === s)?.label ?? s;
