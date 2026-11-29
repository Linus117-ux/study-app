import { z } from "zod";

export const GeneratedSchema = z.object({
  cards: z.array(z.object({ front: z.string(), back: z.string() })),
  questions: z.array(
    z.object({
      question: z.string(),
      solution: z.string().describe("Full worked solution, step by step"),
      marks: z.number().nullable(),
    }),
  ),
});
export type Generated = z.infer<typeof GeneratedSchema>;

export const HintSchema = z.object({ hint: z.string() });

export const SolveSchema = z.object({
  question: z.string().describe("The question exactly as written in the photo"),
  solution: z.string().describe("Worked solution, one step per line"),
  final_answer: z.string(),
  topic: z.string().describe("Short topic name, e.g. 'Poisson distribution'"),
});
export type Solved = z.infer<typeof SolveSchema>;

export const SyllabusSchema = z.object({
  chapters: z.array(z.object({ title: z.string(), topics: z.array(z.string()) })),
});
export type Syllabus = z.infer<typeof SyllabusSchema>;

export const FeynmanSchema = z.object({
  score: z.number().describe("0-100: how complete and correct the explanation is"),
  verdict: z.string().describe("One sentence overall judgement"),
  gaps: z.array(z.string()).describe("Important ideas missing from the explanation"),
  misconceptions: z.array(z.string()).describe("Statements that are wrong or misleading"),
  improved_explanation: z.string().describe("A short, correct explanation in simple words"),
});
export type Feynman = z.infer<typeof FeynmanSchema>;

export const OcrSchema = z.object({ text: z.string().describe("Everything in the image as clean notes (Markdown + LaTeX)") });
export const SummarySchema = z.object({ summary: z.string(), key_points: z.array(z.string()) });

export const IracSchema = z.object({
  score: z.number().describe("0-100 against a university law exam standard"),
  issue: z.string().describe("Feedback on issue spotting"),
  rule: z.string().describe("Feedback on the statement of law and authorities"),
  application: z.string().describe("Feedback on applying the law to the facts"),
  conclusion: z.string().describe("Feedback on the conclusion"),
  authorities_to_cite: z.array(z.string()).describe("Cases or statutes the answer should have used"),
  model_outline: z.string().describe("A short model IRAC outline"),
});
export type IracFeedback = z.infer<typeof IracSchema>;
