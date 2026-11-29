/** "1:02:03", "12:34", "95" or "1h2m3s" → seconds. */
export function parseTime(s: string): number | null {
  const t = s.trim();
  if (!t) return null;
  if (/^\d+$/.test(t)) return Number(t);
  const hms = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/i);
  if (hms && (hms[1] || hms[2] || hms[3])) return Number(hms[1] ?? 0) * 3600 + Number(hms[2] ?? 0) * 60 + Number(hms[3] ?? 0);
  const parts = t.split(":").map(Number);
  if (parts.some((p) => !Number.isFinite(p))) return null;
  return parts.reduce((acc, p) => acc * 60 + p, 0);
}

export function fmtTime(sec: number): string {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}

export function platformOf(url: string): string {
  try {
    const h = new URL(url).hostname.replace(/^www\./, "");
    if (h.includes("youtube") || h === "youtu.be") return "youtube";
    if (h.includes("twitch")) return "twitch";
    if (h === "x.com" || h.includes("twitter")) return "x";
    if (h.includes("reddit")) return "reddit";
    if (h.includes("tiktok")) return "tiktok";
    if (h.includes("instagram")) return "instagram";
    if (h.includes("kick.com")) return "kick";
    return "web";
  } catch {
    return "web";
  }
}

/** Link to a moment: YouTube/Twitch support a start time in the URL. */
export function linkAt(url: string, seconds: number): string {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtube") || u.hostname === "youtu.be") u.searchParams.set("t", `${seconds}s`);
    else if (u.hostname.includes("twitch")) u.searchParams.set("t", `${Math.floor(seconds / 3600)}h${Math.floor((seconds % 3600) / 60)}m${seconds % 60}s`);
    else return url;
    return u.toString();
  } catch {
    return url;
  }
}

/** Pull a URL out of shared text (Android share often puts the link in "text"). */
export function extractUrl(...parts: (string | null | undefined)[]): string | null {
  for (const p of parts) {
    const m = p?.match(/https?:\/\/\S+/);
    if (m) return m[0].replace(/[),.]+$/, "");
  }
  return null;
}

export function fillTemplate(body: string, v: Record<string, string | null | undefined>): string {
  return body.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "").replace(/[ \t]+\n/g, "\n").trim();
}

export const CLIP_STATUSES = ["found", "clipped", "edited", "captioned", "posted"] as const;
export const CLIP_TYPES = ["news", "leak", "gameplay", "reaction", "trailer", "other"] as const;
export const PLATFORMS = [
  { key: "shorts", label: "YouTube Shorts" },
  { key: "tiktok", label: "TikTok" },
  { key: "reels", label: "Instagram Reels" },
] as const;
export const PERMISSIONS = ["unknown", "requested", "granted", "denied", "not_needed"] as const;
