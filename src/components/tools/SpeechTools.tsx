"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const clock = (ms: number) => {
  const s = Math.max(0, Math.round(Math.abs(ms) / 1000));
  return `${ms < 0 ? "+" : ""}${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** Presentation timer with section cues and warnings (amber at 1 min left, red when over). */
export function PresentationTimer() {
  const [target, setTarget] = useState(5);
  const [startAt, setStartAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!startAt) return;
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [startAt]);
  const total = target * 60_000;
  const elapsed = startAt ? now - startAt : 0;
  const left = total - elapsed;
  const phase = elapsed < total * 0.15 ? "Introduction" : elapsed < total * 0.85 ? "Main points" : left > 0 ? "Conclusion" : "Over time — wrap up";
  const colour = left < 0 ? "bg-red-600" : left < 60_000 ? "bg-amber-500" : "bg-emerald-600";
  return (
    <div className="space-y-4">
      <div className={`rounded-3xl p-8 text-center text-white transition-colors ${startAt ? colour : "bg-zinc-700"}`}>
        <p className="text-sm tracking-widest uppercase opacity-80">{startAt ? phase : "Ready"}</p>
        <p className="text-7xl font-bold tabular-nums">{clock(startAt ? left : total)}</p>
        <p className="text-sm opacity-80">elapsed {clock(elapsed)}</p>
      </div>
      <div className="flex items-center gap-2">
        <label className="label mb-0" htmlFor="pt-min">Target</label>
        <input id="pt-min" className="input w-24" type="number" min={1} max={60} value={target} disabled={!!startAt} onChange={(e) => setTarget(Number(e.target.value) || 1)} />
        <span className="text-sm text-zinc-500">min</span>
        <button className="btn-primary ml-auto" onClick={() => { setStartAt(startAt ? null : Date.now()); setNow(Date.now()); }}>{startAt ? "Stop" : "Start"}</button>
      </div>
      <p className="text-xs text-zinc-500">Cues: introduction for the first 15%, conclusion in the last 15%. Green → amber with 1 minute left → red when over.</p>
    </div>
  );
}

/** Record a practice speech; save it to the unit's files, where it can be transcribed for words-per-minute and filler words. */
export function SpeechRecorder({ unitId }: { unitId: string }) {
  const [state, setState] = useState<"idle" | "recording" | "done">("idle");
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [startAt, setStartAt] = useState(0);
  const [now, setNow] = useState(0);
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<MediaRecorder | null>(null);

  useEffect(() => {
    if (state !== "recording") return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [state]);

  async function start() {
    setError(null);
    setSaved(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const b = new Blob(chunks, { type: r.mimeType || "audio/webm" });
        setBlob(b);
        setBlobUrl(URL.createObjectURL(b));
        setState("done");
      };
      r.start();
      rec.current = r;
      setStartAt(Date.now());
      setNow(Date.now());
      setState("recording");
    } catch {
      setError("Microphone not available. Allow microphone access for this site and try again.");
    }
  }

  async function save() {
    if (!blob) return;
    const supabase = createClient();
    const { data } = await supabase.auth.getUser();
    const ext = blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm";
    const name = `Speech practice ${new Date().toLocaleString().replace(/[/:,]/g, "-")}.${ext}`;
    const path = `${data.user!.id}/${crypto.randomUUID()}/${name.replace(/\s+/g, "_")}`;
    const up = await supabase.storage.from("study-files").upload(path, blob, { contentType: blob.type });
    if (up.error) return setError(up.error.message);
    const ins = await supabase.from("files").insert({ unit_id: unitId, kind: "file", name, storage_path: path, mime_type: blob.type, size_bytes: blob.size }).select("id").single();
    if (ins.error) return setError(ins.error.message);
    setSaved(ins.data.id);
  }

  return (
    <div className="space-y-3">
      <div className="card flex items-center gap-3">
        {state === "recording" ? (
          <button className="btn min-h-14 flex-1 bg-red-600 text-white" onClick={() => rec.current?.stop()}>■ Stop ({clock(now - startAt)})</button>
        ) : (
          <button className="btn-primary min-h-14 flex-1" onClick={start}>● {state === "done" ? "Record again" : "Record"}</button>
        )}
      </div>
      {blobUrl && state === "done" && (
        <div className="card space-y-2">
          <audio controls src={blobUrl} className="w-full" />
          {saved ? (
            <Link href={`/files/${saved}`} className="btn-secondary w-full">Saved — open to transcribe and see your pace →</Link>
          ) : (
            <button className="btn-secondary w-full" onClick={save}>Save recording</button>
          )}
        </div>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
