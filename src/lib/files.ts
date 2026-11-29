export function formatBytes(n: number | null | undefined): string {
  if (!n) return "";
  const units = ["B", "KB", "MB", "GB"];
  let i = 0;
  let v = n;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v < 10 && i > 0 ? v.toFixed(1) : Math.round(v)} ${units[i]}`;
}

export type PreviewKind = "image" | "pdf" | "audio" | "video" | "text" | "youtube" | "link" | "none";

export function previewKind(f: { kind: string; mime_type: string | null; name: string; url: string | null }): PreviewKind {
  if (f.kind === "link") return f.url && youtubeId(f.url) ? "youtube" : "link";
  const mime = f.mime_type ?? "";
  const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
  if (mime.startsWith("image/")) return "image";
  if (mime === "application/pdf" || ext === "pdf") return "pdf";
  if (mime.startsWith("audio/")) return "audio";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("text/") || ["csv", "txt", "md", "json", "tex"].includes(ext)) return "text";
  return "none";
}

export function fileBadge(f: { kind: string; mime_type: string | null; name: string }): string {
  if (f.kind === "link") return "LINK";
  const ext = f.name.includes(".") ? f.name.split(".").pop()!.toUpperCase() : "";
  return ext.slice(0, 4) || "FILE";
}

export function youtubeId(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname === "youtu.be") return u.pathname.slice(1) || null;
    if (u.hostname.endsWith("youtube.com")) {
      if (u.pathname === "/watch") return u.searchParams.get("v");
      const m = u.pathname.match(/^\/(shorts|embed|live)\/([\w-]+)/);
      if (m) return m[2];
    }
  } catch {}
  return null;
}

/** Storage-safe file name (keeps the extension). */
export function safeName(name: string): string {
  return name.normalize("NFKD").replace(/[^\w.\-]+/g, "_").replace(/_+/g, "_").slice(-120) || "file";
}
