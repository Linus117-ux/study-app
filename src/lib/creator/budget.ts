/** Channel-time rules: study goals first, channel time after. Pure, so the extension/app can share it. */
export type ChannelKind = "research" | "news" | "priority_news" | "editing" | "posting";

export type BudgetInput = {
  studyMinutesToday: number;
  unlockMinutes: number;       // study minutes needed before channel time opens
  dailyMinutes: number;        // channel minutes per normal day
  researchCap: number;         // max minutes per research/news session
  examWeekMinutes: number;     // one short session a day in exam weeks
  daysToNextAssessment: number | null;
  sessionsToday: { kind: ChannelKind; minutes: number }[];
};

export type Budget = {
  examWeek: boolean;
  unlocked: boolean;
  usedMinutes: number;
  remainingMinutes: number;
  priorityNewsAvailable: boolean; // 30-minute window for same-day news, even before the study goal
  newsWindowUsed: boolean;
  allowed: { kind: ChannelKind; maxMinutes: number }[];
  message: string;
};

export const KIND_LABEL: Record<ChannelKind, string> = {
  research: "Research",
  news: "News window",
  priority_news: "Same-day news (priority)",
  editing: "Batch editing",
  posting: "Posting",
};

export function channelBudget(i: BudgetInput): Budget {
  const examWeek = i.daysToNextAssessment !== null && i.daysToNextAssessment <= 7;
  const regular = i.sessionsToday.filter((s) => s.kind !== "priority_news");
  const usedMinutes = regular.reduce((s, x) => s + x.minutes, 0);
  const priorityUsed = i.sessionsToday.some((s) => s.kind === "priority_news");
  const newsWindowUsed = i.sessionsToday.some((s) => s.kind === "news");
  const priorityNewsAvailable = !priorityUsed;
  const unlocked = i.studyMinutesToday >= i.unlockMinutes;
  const allowed: Budget["allowed"] = [];
  if (priorityNewsAvailable) allowed.push({ kind: "priority_news", maxMinutes: 30 });

  if (examWeek) {
    const remaining = regular.length > 0 ? 0 : i.examWeekMinutes;
    if (unlocked && remaining > 0) {
      for (const kind of ["editing", "posting", "research"] as ChannelKind[]) allowed.push({ kind, maxMinutes: remaining });
    }
    return {
      examWeek,
      unlocked,
      usedMinutes,
      remainingMinutes: unlocked ? remaining : 0,
      priorityNewsAvailable,
      newsWindowUsed,
      allowed,
      message: !unlocked
        ? `Exam week: study ${i.unlockMinutes - i.studyMinutesToday} more minutes to unlock one ${i.examWeekMinutes}-minute channel session.`
        : remaining > 0
          ? `Exam week: one ${i.examWeekMinutes}-minute session today.`
          : "Exam week: today's channel session is used. Back to revision.",
    };
  }

  const remaining = Math.max(0, i.dailyMinutes - usedMinutes);
  if (unlocked && remaining > 0) {
    allowed.push({ kind: "research", maxMinutes: Math.min(i.researchCap, remaining) });
    if (!newsWindowUsed) allowed.push({ kind: "news", maxMinutes: Math.min(i.researchCap, remaining) });
    allowed.push({ kind: "editing", maxMinutes: remaining });
    allowed.push({ kind: "posting", maxMinutes: Math.min(30, remaining) });
  }
  return {
    examWeek,
    unlocked,
    usedMinutes,
    remainingMinutes: unlocked ? remaining : 0,
    priorityNewsAvailable,
    newsWindowUsed,
    allowed,
    message: !unlocked
      ? `Study ${i.unlockMinutes - i.studyMinutesToday} more minutes to unlock channel time.`
      : remaining > 0
        ? `${remaining} channel minutes left today.`
        : "Channel time used up for today.",
  };
}
