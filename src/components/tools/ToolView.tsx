"use client";

import type { ToolKey } from "@/lib/tools/catalog";
import { DeSolver } from "./DeSolver";
import { DistributionVisualiser } from "./DistributionVisualiser";
import { Grapher } from "./Grapher";
import { AdAs, IsLm } from "./MacroSimulators";
import { QuestionGenerator } from "./QuestionGenerator";
import { Consolidation, IfrsReference, JournalDrill } from "./ReportingTools";
import { PresentationTimer } from "./SpeechTools";
import { TvmCalculator } from "./TvmCalculator";

/** Tools that need no saved data. */
export function ToolView({ tool, generatorKey, chapters = [] }: { tool: ToolKey; generatorKey?: string; chapters?: { id: string; title: string }[] }) {
  switch (tool) {
    case "tvm": return <TvmCalculator />;
    case "distributions": return <DistributionVisualiser />;
    case "grapher": return <Grapher />;
    case "de": return <DeSolver />;
    case "islm": return <IsLm />;
    case "adas": return <AdAs />;
    case "journals": return <JournalDrill />;
    case "consolidation": return <Consolidation />;
    case "ifrs": return <IfrsReference />;
    case "presentation": return <PresentationTimer />;
    case "generator": return <QuestionGenerator unitKey={generatorKey} chapters={chapters} />;
    default: return null;
  }
}
