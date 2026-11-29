import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, Skeleton } from "@/components/PageHeader";
import { Practice, type PracticeQuestion } from "@/components/Practice";

export const metadata = { title: "Practice" };

export default function PracticePage({ searchParams }: PageProps<"/practice">) {
  return (
    <Suspense fallback={<Skeleton lines={3} />}>
      <PracticeLoader searchParams={searchParams} />
    </Suspense>
  );
}

const QUESTION_FIELDS = "id, question, solution, marks, source, type, options, answer, difficulty, chapters!inner(id, title, units!inner(name, colour))";

async function PracticeLoader({ searchParams }: Pick<PageProps<"/practice">, "searchParams">) {
  const sp = await searchParams;
  const chapterId = typeof sp.chapter === "string" ? sp.chapter : null;
  const supabase = await createClient();

  let questions: PracticeQuestion[] = [];
  let title = "Practice";
  let back = "/units";

  if (chapterId) {
    const { data } = await supabase
      .from("questions")
      .select(QUESTION_FIELDS)
      .eq("chapter_id", chapterId)
      .is("archived_at", null)
      .order("created_at");
    questions = (data ?? []).map(toPractice);
    title = data?.[0]?.chapters.title ?? "Practice";
    back = `/chapters/${chapterId}`;
  } else {
    // Mistake log: open mistakes that are due now
    const { data } = await supabase
      .from("mistakes")
      .select(`correct_streak, questions!inner(${QUESTION_FIELDS})`)
      .is("resolved_at", null)
      .lte("due_at", new Date().toISOString())
      .order("due_at");
    questions = (data ?? []).map((m) => ({ ...toPractice(m.questions), streak: m.correct_streak }));
    title = "Mistake practice";
    back = "/mistakes";
  }

  // New key per request so each visit starts a fresh run (routes stay mounted between navigations).
  // This server component renders once per request, so a timestamp is intended here.
  // eslint-disable-next-line react-hooks/purity
  const runKey = `${chapterId ?? "mistakes"}-${Date.now()}`;

  return (
    <>
      <PageHeader title={title} back={back} subtitle={chapterId ? "Chapter questions" : "Each mistake clears after 3 correct answers in a row"} />
      <Practice key={runKey} questions={questions} doneHref={back} doneLabel="Done" />
    </>
  );
}

function toPractice(q: {
  id: string;
  type: string;
  options: unknown;
  answer: string | null;
  difficulty: string | null;
  question: string;
  solution: string;
  marks: number | null;
  source: string | null;
  chapters: { title: string; units: { name: string; colour: string } };
}): PracticeQuestion {
  return {
    id: q.id,
    question: q.question,
    solution: q.solution,
    marks: q.marks,
    source: q.source,
    type: q.type,
    options: Array.isArray(q.options) ? (q.options as string[]) : null,
    answer: q.answer,
    difficulty: q.difficulty,
    chapter: q.chapters.title,
    unit: q.chapters.units.name,
    colour: q.chapters.units.colour,
  };
}
