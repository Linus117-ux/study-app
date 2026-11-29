import "server-only";

export class TranscriptionNotConfiguredError extends Error {
  constructor() {
    super("Transcription is not set up: add OPENAI_API_KEY (used for Whisper speech-to-text) to the app's environment variables.");
  }
}

export type Segment = { start: number; end: number; text: string };

/** Speech-to-text with timestamps via the Whisper API (max 25 MB per file). */
export async function transcribe(name: string, mime: string, bytes: Buffer): Promise<{ text: string; segments: Segment[] }> {
  if (process.env.AI_MOCK === "1") {
    return { text: "Today we cover the IS-LM model. The IS curve shows goods market equilibrium.", segments: [
      { start: 0, end: 4.2, text: "Today we cover the IS-LM model." },
      { start: 4.2, end: 9.8, text: "The IS curve shows goods market equilibrium." },
    ] };
  }
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new TranscriptionNotConfiguredError();
  if (bytes.length > 25 * 1024 * 1024) {
    throw new Error("Recordings over 25 MB can't be transcribed in one go. Export the audio only (e.g. .mp3 or .m4a at 64 kbps) and upload that.");
  }
  const form = new FormData();
  form.append("file", new Blob([new Uint8Array(bytes)], { type: mime || "application/octet-stream" }), name);
  form.append("model", "whisper-1");
  form.append("response_format", "verbose_json");
  const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}` },
    body: form,
  });
  if (!res.ok) throw new Error(`Transcription failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
  const json = (await res.json()) as { text: string; segments?: { start: number; end: number; text: string }[] };
  return {
    text: json.text,
    segments: (json.segments ?? []).map((s) => ({ start: s.start, end: s.end, text: s.text.trim() })),
  };
}


