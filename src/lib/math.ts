import katex from "katex";

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Render plain text containing $inline$ and $$display$$ LaTeX to safe HTML.
 * Non-maths text is escaped; use with `whitespace-pre-wrap` to keep line breaks.
 * Write \$ for a literal dollar sign (e.g. "\$100").
 */
export function renderMathText(text: string): string {
  const out: string[] = [];
  const re = /\$\$([\s\S]+?)\$\$|(?<!\\)\$((?:\\\$|[^$\n])+?)\$/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    out.push(escapeHtml(text.slice(last, m.index).replace(/\\\$/g, "$")));
    const display = m[1] !== undefined;
    out.push(
      katex.renderToString(display ? m[1] : m[2], {
        displayMode: display,
        throwOnError: false,
        output: "html",
      }),
    );
    last = m.index + m[0].length;
  }
  out.push(escapeHtml(text.slice(last).replace(/\\\$/g, "$")));
  return out.join("");
}
