/** Which tools belong to which unit (matched on the unit's name). */
export type ToolKey =
  | "tvm"
  | "distributions"
  | "grapher"
  | "de"
  | "islm"
  | "adas"
  | "journals"
  | "consolidation"
  | "ifrs"
  | "presentation"
  | "generator"
  | "formulas"
  | "cases"
  | "irac"
  | "speech";

export const TOOLS: Record<ToolKey, { title: string; blurb: string; perUnit?: boolean }> = {
  tvm: { title: "TVM calculator", blurb: "NPV, IRR, annuities, bonds, WACC with workings" },
  distributions: { title: "Distribution visualiser", blurb: "Binomial, Poisson and normal with sliders" },
  grapher: { title: "Function grapher", blurb: "Plot f(x), its derivative and integrals" },
  de: { title: "DE solver", blurb: "Step-by-step methods, slope fields, Euler and RK4" },
  islm: { title: "IS-LM simulator", blurb: "Shift fiscal and monetary policy" },
  adas: { title: "AD-AS simulator", blurb: "Demand and supply shocks, output gaps" },
  journals: { title: "Journal-entry drills", blurb: "Scenarios to debits and credits" },
  consolidation: { title: "Consolidation workings", blurb: "Goodwill, NCI and group RE (W2 to W5)" },
  ifrs: { title: "IFRS quick reference", blurb: "Key rules of the main standards" },
  presentation: { title: "Presentation timer", blurb: "Section cues and over-time warnings" },
  generator: { title: "Random practice", blurb: "Fresh numbers every time, instant marking" },
  formulas: { title: "Formula sheet", blurb: "Your formulas by chapter, printable", perUnit: true },
  cases: { title: "Case briefs", blurb: "Facts, issue, rule, holding; quiz mode", perUnit: true },
  irac: { title: "IRAC essay practice", blurb: "Structured answers with AI marking", perUnit: true },
  speech: { title: "Speech practice", blurb: "Record, transcribe, check your pace", perUnit: true },
};

export function toolsForUnit(name: string): { tools: ToolKey[]; generatorKey?: string } {
  const n = name.toLowerCase();
  if (n.includes("probab") || n.includes("statist")) return { tools: ["distributions", "generator", "formulas"], generatorKey: "probability" };
  if (n.includes("differential")) return { tools: ["de", "grapher", "generator", "formulas"], generatorKey: "de" };
  if (n.includes("calculus") || n.includes("math")) return { tools: ["grapher", "generator", "formulas"], generatorKey: "calculus" };
  if (n.includes("finance") || n.includes("investment")) return { tools: ["tvm", "generator", "formulas"], generatorKey: "finance" };
  if (n.includes("reporting") || n.includes("accounting")) return { tools: ["journals", "consolidation", "ifrs", "formulas"] };
  if (n.includes("econom")) return { tools: ["islm", "adas", "formulas"] };
  if (n.includes("law")) return { tools: ["cases", "irac"] };
  if (n.includes("communication")) return { tools: ["presentation", "speech"] };
  return { tools: ["formulas"] };
}
