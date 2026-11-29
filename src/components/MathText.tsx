import { renderMathText } from "@/lib/math";

export function MathText({ text, className = "" }: { text: string; className?: string }) {
  return (
    <div
      className={`math-text whitespace-pre-wrap break-words ${className}`}
      dangerouslySetInnerHTML={{ __html: renderMathText(text) }}
    />
  );
}
