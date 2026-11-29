"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { KIND_LABEL, type Budget, type ChannelKind } from "@/lib/creator/budget";
import { clearActiveSession, setActiveSession } from "@/lib/active-session";

type Running = { id: string; kind: ChannelKind; startedAt: number; endsAt: number };
const KEY = "channel-session";

/** Runs one capped channel session; logs the minutes when it ends or is stopped. */
export function ChannelTimer({ budget }: { budget: Budget }) {
  const router = useRouter();
  const [running, setRunning] = useState<Running | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [kind, setKind] = useState<ChannelKind | "">(budget.allowed[0]?.kind ?? "");
  const [minutes, setMinutes] = useState(budget.allowed[0]?.maxMinutes ?? 0);
  const [msg, setMsg] = useState<string | null>(null);
  const runRef = useRef(running);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restore a running session on mount
      if (saved) setRunning(JSON.parse(saved));
    } catch {}
  }, []);

  useEffect(() => {
    runRef.current = running;
  });

  async function finish(r: Running, endedAt: number, reason: string) {
    localStorage.removeItem(KEY);
    setRunning(null);
    clearActiveSession("channel");
    const mins = Math.max(0, Math.round((Math.min(endedAt, r.endsAt) - r.startedAt) / 60_000));
    await createClient().from("channel_sessions").upsert(
      { id: r.id, kind: r.kind, minutes: mins, started_at: new Date(r.startedAt).toISOString(), ended_at: new Date(endedAt).toISOString() },
      { onConflict: "id", ignoreDuplicates: true },
    );
    setMsg(`${reason} Logged ${mins} min of ${KIND_LABEL[r.kind].toLowerCase()}.`);
    router.refresh();
  }

  useEffect(() => {
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      const r = runRef.current;
      if (r && t >= r.endsAt) {
        try { navigator.vibrate?.([300, 150, 300]); } catch {}
        finish(r, r.endsAt, "Time's up — close those tabs.");
      }
    }, 500);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (running) {
    const left = Math.max(0, running.endsAt - now);
    return (
      <div className="rounded-3xl bg-fuchsia-600 p-6 text-center text-white">
        <p className="text-xs tracking-widest uppercase opacity-80">{KIND_LABEL[running.kind]}</p>
        <p className="text-6xl font-bold tabular-nums">{Math.floor(left / 60_000)}:{String(Math.floor((left % 60_000) / 1000)).padStart(2, "0")}</p>
        <button className="btn mt-3 bg-white/20 text-white" onClick={() => finish(running, Date.now(), "Stopped early.")}>Stop</button>
      </div>
    );
  }

  const option = budget.allowed.find((a) => a.kind === kind);
  return (
    <div className="card space-y-3">
      <p className={`text-sm ${budget.unlocked ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400"}`}>{budget.message}</p>
      {budget.allowed.length === 0 ? (
        <p className="text-sm text-zinc-500">No channel session available right now.</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2">
            <select className="input" value={kind} onChange={(e) => { const k = e.target.value as ChannelKind; setKind(k); setMinutes(budget.allowed.find((a) => a.kind === k)?.maxMinutes ?? 0); }} aria-label="Session type">
              {budget.allowed.map((a) => <option key={a.kind} value={a.kind}>{KIND_LABEL[a.kind]} (max {a.maxMinutes}m)</option>)}
            </select>
            <input className="input" type="number" min={1} max={option?.maxMinutes ?? 1} value={minutes} onChange={(e) => setMinutes(Math.min(option?.maxMinutes ?? 1, Math.max(1, Number(e.target.value))))} aria-label="Minutes" />
          </div>
          <button
            className="btn min-h-14 w-full bg-fuchsia-600 text-base text-white hover:bg-fuchsia-500"
            disabled={!option}
            onClick={() => {
              const r = { id: crypto.randomUUID(), kind: kind as ChannelKind, startedAt: Date.now(), endsAt: Date.now() + minutes * 60_000 };
              localStorage.setItem(KEY, JSON.stringify(r));
              setRunning(r);
              setActiveSession({ kind: "channel", detail: r.kind, endsAt: r.endsAt });
              setMsg(null);
            }}
          >
            Start {minutes}-minute {option ? KIND_LABEL[option.kind].toLowerCase() : ""} session
          </button>
        </>
      )}
      {msg && <p className="text-sm text-zinc-500">{msg}</p>}
    </div>
  );
}
