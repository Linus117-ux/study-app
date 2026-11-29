import { renderMathText } from "@/lib/math";

export function MathText({ text, className = "", inline = false }: { text: string; className?: string; inline?: boolean }) {
  const Tag = inline ? "span" : "div";
  return (
    <Tag
      className={`math-text whitespace-pre-wrap break-words ${className}`}
      dangerouslySetInnerHTML={{ __html: renderMathText(text) }}
    />
  );
}
