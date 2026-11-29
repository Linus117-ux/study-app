import "server-only";
import JSZip from "jszip";

/** Plain text from PDF, Word, PowerPoint or text files, without any AI call. Null if unsupported. */
export async function extractLocalText(name: string, mime: string, bytes: Buffer): Promise<{ text: string; source: "pdf" | "docx" | "pptx" | "text" } | null> {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (mime === "application/pdf" || ext === "pdf") {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(new Uint8Array(bytes));
    const { text } = await extractText(pdf, { mergePages: false });
    const pages = Array.isArray(text) ? text : [text];
    return { text: pages.map((t, i) => `--- Page ${i + 1} ---\n${t}`).join("\n\n"), source: "pdf" };
  }
  if (ext === "docx") {
    const mammoth = await import("mammoth");
    const { value } = await mammoth.extractRawText({ buffer: bytes });
    return { text: value, source: "docx" };
  }
  if (ext === "pptx") {
    const zip = await JSZip.loadAsync(bytes);
    const slides = Object.keys(zip.files)
      .filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f))
      .sort((a, b) => Number(a.match(/\d+/)![0]) - Number(b.match(/\d+/)![0]));
    const out: string[] = [];
    for (const [i, f] of slides.entries()) {
      const xml = await zip.file(f)!.async("string");
      const paras = xml.split(/<\/a:p>/).map((p) => [...p.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => m[1]).join("")).filter(Boolean);
      out.push(`--- Slide ${i + 1} ---\n${decode(paras.join("\n"))}`);
    }
    return { text: out.join("\n\n"), source: "pptx" };
  }
  if (mime.startsWith("text/") || ["txt", "md", "csv", "tsv", "tex", "json"].includes(ext)) {
    return { text: bytes.toString("utf8"), source: "text" };
  }
  return null;
}

const decode = (s: string) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

export const isAudioVideo = (mime: string, name: string) =>
  mime.startsWith("audio/") || mime.startsWith("video/") || /\.(mp3|m4a|wav|ogg|webm|mp4|mpeg|mpga|mov)$/i.test(name);
export const isImage = (mime: string) => /^image\/(jpeg|png|gif|webp)$/.test(mime);
