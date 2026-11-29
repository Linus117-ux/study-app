/**
 * "Bring your own AI": build a prompt to paste into Claude/ChatGPT with your notes attached,
 * then parse the JSON reply into flashcards and questions for a chapter.
 */

export function buildPrompt(unit: string, chapter: string, cards: number, questions: number): string {
  return `Using only the attached notes, create study material for:
Unit: ${unit}
Chapter: ${chapter}

Make:
- ${cards} flashcards: key definitions, formulas (with what each symbol means), and concepts likely to be examined.
- ${questions} practice questions: a mix of multiple choice, short answer and calculation questions, from easy to hard. For calculations, show full step-by-step working in the explanation, like a model exam answer.

Rules:
- Stick to what's in the notes; don't introduce topics they don't cover.
- Keep flashcard fronts short; backs can be 1–3 sentences.
- Write maths in LaTeX: $...$ inline and $$...$$ on its own line. Write \\$ for a dollar sign.
- Reply with ONLY valid JSON, no other text, in exactly this format:

{
  "unit": "",
  "chapter": "",
  "flashcards": [{ "front": "", "back": "" }],
  "questions": [{
    "type": "mcq | short | calculation",
    "question": "",
    "options": [],
    "answer": "",
    "explanation": "",
    "difficulty": "easy | medium | hard"
  }]
}`;
}

export type ImportedCard = { front: string; back: string };
export type ImportedQuestion = {
  type: "mcq" | "short" | "calculation";
  question: string;
  options: string[];
  answer: string;
  explanation: string;
  difficulty: "easy" | "medium" | "hard" | null;
};
export type ImportResult = { unit: string; chapter: string; flashcards: ImportedCard[]; questions: ImportedQuestion[]; warnings: string[] };

const str = (v: unknown) => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");

/** Pull the JSON object out of a reply that may include ```json fences or extra text. */
function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = (fenced ? fenced[1] : text).trim();
  try {
    return JSON.parse(body);
  } catch {
    const start = body.indexOf("{");
    const end = body.lastIndexOf("}");
    if (start >= 0 && end > start) {
      const slice = body.slice(start, end + 1);
      try {
        return JSON.parse(slice);
      } catch {
        // Common slip: trailing commas before } or ]
        return JSON.parse(slice.replace(/,\s*([}\]])/g, "$1"));
      }
    }
    throw new Error("No JSON found in the pasted text.");
  }
}

const stripLabel = (s: string) => s.replace(/^\s*(?:\(?[A-Ha-h]\)|[A-Ha-h][.):])\s+/, "").trim();

/** Work out which option an MCQ answer refers to: a letter ("B"), "B) text", or the option text itself. */
export function resolveMcqAnswer(answer: string, options: string[]): string | null {
  const a = answer.trim();
  const letter = a.match(/^\(?([A-Ha-h])(?:\)|\.|:|\s|$)/);
  if (letter && (a.length <= 3 || stripLabel(a) !== a)) {
    const idx = letter[1].toUpperCase().charCodeAt(0) - 65;
    if (options[idx] !== undefined) return options[idx];
  }
  const norm = (s: string) => stripLabel(s).toLowerCase().replace(/\s+/g, " ");
  return options.find((o) => norm(o) === norm(a)) ?? options.find((o) => norm(a).includes(norm(o)) || norm(o).includes(norm(a))) ?? null;
}

export function parseImport(text: string): ImportResult {
  if (!text.trim()) throw new Error("Paste the AI's reply first.");
  let data: unknown;
  try {
    data = extractJson(text);
  } catch (e) {
    throw new Error(`That isn't valid JSON (${(e as Error).message}). Ask the AI to "reply with only the JSON" and paste again.`);
  }
  if (!data || typeof data !== "object") throw new Error("The JSON should be an object with flashcards and questions.");
  const d = data as Record<string, unknown>;
  const warnings: string[] = [];

  const flashcards: ImportedCard[] = (Array.isArray(d.flashcards) ? d.flashcards : [])
    .map((c) => ({ front: str((c as Record<string, unknown>)?.front), back: str((c as Record<string, unknown>)?.back) }))
    .filter((c) => {
      if (!c.front || !c.back) return false;
      return true;
    });
  const rawCards = Array.isArray(d.flashcards) ? d.flashcards.length : 0;
  if (rawCards > flashcards.length) warnings.push(`${rawCards - flashcards.length} flashcard(s) were missing a front or back and were skipped.`);

  const questions: ImportedQuestion[] = [];
  for (const [i, raw] of (Array.isArray(d.questions) ? d.questions : []).entries()) {
    const q = (raw ?? {}) as Record<string, unknown>;
    const question = str(q.question);
    if (!question) {
      warnings.push(`Question ${i + 1} had no text and was skipped.`);
      continue;
    }
    const options = (Array.isArray(q.options) ? q.options : []).map(str).filter(Boolean);
    let type = str(q.type).toLowerCase();
    if (!["mcq", "short", "calculation"].includes(type)) type = options.length >= 2 ? "mcq" : "short";
    let answer = str(q.answer);
    if (type === "mcq") {
      if (options.length < 2) {
        warnings.push(`Question ${i + 1} was marked multiple choice but had no options; saved as short answer.`);
        type = "short";
      } else {
        const resolved = resolveMcqAnswer(answer, options);
        if (resolved) answer = resolved;
        else warnings.push(`Question ${i + 1}: couldn't match the answer "${answer}" to an option; check it after saving.`);
      }
    }
    const diff = str(q.difficulty).toLowerCase();
    questions.push({
      type: type as ImportedQuestion["type"],
      question,
      options: type === "mcq" ? options.map(stripLabel) : [],
      answer: type === "mcq" ? stripLabel(answer) : answer,
      explanation: str(q.explanation),
      difficulty: diff === "easy" || diff === "medium" || diff === "hard" ? diff : null,
    });
  }
  if (!flashcards.length && !questions.length) throw new Error("No flashcards or questions found in the JSON.");
  return { unit: str(d.unit), chapter: str(d.chapter), flashcards, questions, warnings };
}

/** Worked solution text stored in the question bank. */
export function solutionText(q: ImportedQuestion): string {
  const ans = q.answer ? `**Answer:** ${q.answer}` : "";
  return [q.explanation, ans].filter(Boolean).join("\n\n");
}
