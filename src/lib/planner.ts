import { daysUntil } from "./dates";

export type PlanKind = "learn" | "practice" | "revise" | "review" | "mistakes";

export type PlannerChapter = {
  id: string;
  title: string;
  unitId: string;
  unitName: string;
  creditWeight: number;
  mastery: number; // 0..1
  nextAssessment: { label: string; date: string } | null; // next CAT or exam (on or after today)
  missedMinutes: number; // unfinished planned minutes from earlier days
};

export type PlannedItem = {
  unitId: string | null;
  chapterId: string | null;
  kind: PlanKind;
  minutes: number;
  reason: string;
};

export type PlannerInput = {
  today: string; // YYYY-MM-DD
  dailyMinutes: number;
  slotMinutes: number; // e.g. 25 or 50
  chapters: PlannerChapter[];
  dueCards: number;
  dueMistakes: number;
};

/** How much a chapter deserves time today: weaker, heavier, sooner and missed get more. */
export function chapterWeight(c: PlannerChapter, today: string): number {
  const days = c.nextAssessment ? Math.max(0, daysUntil(c.nextAssessment.date, today)) : 60;
  const urgency = 1 + 14 / (days + 1);
  const weakness = c.mastery >= 0.85 ? 0.1 : 1 - c.mastery;
  const credits = 0.5 + Math.max(0, c.creditWeight);
  const catchUp = 1 + Math.min(2, c.missedMinutes / 50);
  return weakness * credits * urgency * catchUp;
}

export function kindFor(mastery: number): PlanKind {
  if (mastery < 0.3) return "learn";
  if (mastery < 0.7) return "practice";
  return "revise";
}

export const KIND_LABEL: Record<PlanKind, string> = {
  learn: "Learn",
  practice: "Practise questions",
  revise: "Revise",
  review: "Flashcard review",
  mistakes: "Mistake log",
};

function reasonFor(c: PlannerChapter, today: string): string {
  const parts: string[] = [];
  if (c.nextAssessment) {
    const d = daysUntil(c.nextAssessment.date, today);
    parts.push(`${c.nextAssessment.label} ${d === 0 ? "today" : d === 1 ? "tomorrow" : `in ${d} days`}`);
  }
  parts.push(`${Math.round(c.mastery * 100)}% mastered`);
  if (c.missedMinutes > 0) parts.push("catch-up");
  return parts.join(" · ");
}

/**
 * Build one day's plan: short review/mistake blocks first, then focus slots
 * handed out greedily by weight (halving a chapter's weight each time it gets a
 * slot, max 2 slots per chapter per day so the day stays varied).
 */
export function buildDayPlan(input: PlannerInput): PlannedItem[] {
  const items: PlannedItem[] = [];
  let budget = input.dailyMinutes;

  if (input.dueCards > 0 && budget > 0) {
    const m = Math.min(30, Math.max(10, Math.round(input.dueCards * 0.5)), budget);
    items.push({ unitId: null, chapterId: null, kind: "review", minutes: m, reason: `${input.dueCards} cards due` });
    budget -= m;
  }
  if (input.dueMistakes > 0 && budget > 0) {
    const m = Math.min(25, Math.max(10, input.dueMistakes * 4), budget);
    items.push({ unitId: null, chapterId: null, kind: "mistakes", minutes: m, reason: `${input.dueMistakes} mistakes due` });
    budget -= m;
  }

  const slot = Math.max(10, input.slotMinutes);
  const pool = input.chapters
    .filter((c) => !(c.nextAssessment && daysUntil(c.nextAssessment.date, input.today) < 0))
    .map((c) => ({ c, w: chapterWeight(c, input.today), slots: 0 }));
  const perChapter = new Map<string, number>();

  // Mastered chapters get at most one short revision block a day.
  const maxSlots = (c: PlannerChapter) => (c.mastery >= 0.85 ? 1 : 2);
  while (budget >= Math.min(slot, 15) && pool.some((p) => p.slots < maxSlots(p.c) && p.w > 0)) {
    const best = pool.filter((p) => p.slots < maxSlots(p.c)).sort((a, b) => b.w - a.w)[0];
    if (!best) break;
    const m = Math.min(best.c.mastery >= 0.85 ? Math.min(slot, 25) : slot, budget);
    perChapter.set(best.c.id, (perChapter.get(best.c.id) ?? 0) + m);
    best.slots += 1;
    best.w /= 2;
    budget -= m;
  }

  // One item per chapter, in weight order
  for (const p of pool
    .filter((p) => perChapter.has(p.c.id))
    .sort((a, b) => chapterWeight(b.c, input.today) - chapterWeight(a.c, input.today))) {
    items.push({
      unitId: p.c.unitId,
      chapterId: p.c.id,
      kind: kindFor(p.c.mastery),
      minutes: perChapter.get(p.c.id)!,
      reason: reasonFor(p.c, input.today),
    });
  }
  return items;
}

/** Preview the coming days (mastery assumed unchanged, missed minutes ignored). */
export function buildWeekPreview(input: PlannerInput, days: number): { day: string; items: PlannedItem[] }[] {
  const out: { day: string; items: PlannedItem[] }[] = [];
  for (let i = 1; i <= days; i++) {
    const [y, m, d] = input.today.split("-").map(Number);
    const day = new Date(Date.UTC(y, m - 1, d + i)).toISOString().slice(0, 10);
    out.push({
      day,
      items: buildDayPlan({
        ...input,
        today: day,
        dueCards: 0,
        dueMistakes: 0,
        chapters: input.chapters.map((c) => ({ ...c, missedMinutes: 0 })),
      }),
    });
  }
  return out;
}

/** Consecutive days with any study activity, ending today (or yesterday if today is still empty). */
export function streak(activeDays: Set<string>, today: string): number {
  const [y, m, d] = today.split("-").map(Number);
  let count = 0;
  let offset = activeDays.has(today) ? 0 : 1;
  for (;;) {
    const day = new Date(Date.UTC(y, m - 1, d - offset)).toISOString().slice(0, 10);
    if (!activeDays.has(day)) break;
    count++;
    offset++;
  }
  return count;
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** Monday of the week containing `day`. */
export function weekStart(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  const dow = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
  return addDays(day, -dow);
}
