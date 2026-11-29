"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { queueSession, syncPending } from "@/lib/offline";
import { SawSomething } from "./creator/SawSomething";
import { clearActiveSession, setActiveSession, type Enforcement } from "@/lib/active-session";
import { createClient } from "@/lib/supabase/client";

type Preset = { key: string; label: string; focus: number; rest: number };
type Phase = "idle" | "focus" | "break";

type TimerState = {
  phase: Phase;
  sessionId: string | null;
  mode: string;
  focusMin: number;
  breakMin: number;
  unitId: string;
  chapterId: string;
  startedAt: string | null; // when the focus block began
  endsAt: number | null; // epoch ms, while running
  remainingMs: number | null; // while paused
  planItemId?: string | null; // when started from today's plan
  lock?: boolean; // lock mode: early exit needs the lock phrase
};

const STORAGE_KEY = "focus-timer";
const initial: TimerState = {
  phase: "idle",
  sessionId: null,
  mode: "25/5",
  focusMin: 25,
  breakMin: 5,
  unitId: "",
  chapterId: "",
  startedAt: null,
  endsAt: null,
  remainingMs: null,
};

function chime() {
  try {
    navigator.vibrate?.([300, 150, 300]);
    const ctx = new AudioContext();
    [0, 0.35, 0.7].forEach((t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.25, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.3);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.3);
    });
  } catch {}
}

export function Timer({
  units,
  chapters,
  custom,
  guard,
}: {
  units: { id: string; name: string; colour: string }[];
  chapters: { id: string; title: string; unit_id: string }[];
  custom: { focus: number; rest: number };
  guard: { lockPhrase: string; phoneDown: boolean };
}) {
  const presets: Preset[] = [
    { key: "25/5", label: "25 / 5", focus: 25, rest: 5 },
    { key: "50/10", label: "50 / 10", focus: 50, rest: 10 },
    { key: "custom", label: `Custom ${custom.focus}/${custom.rest}`, focus: custom.focus, rest: custom.rest },
  ];
  const [s, setState] = useState<TimerState>(initial);
  // Every change is saved so a running timer survives reloads, phone sleep and navigation.
  const setS = (next: TimerState) => {
    setState(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
  };
  const [now, setNow] = useState(() => Date.now());
  const [message, setMessage] = useState<string | null>(null);
  const [askPhrase, setAskPhrase] = useState(false);
  const [phrase, setPhrase] = useState("");

  const params = useSearchParams();

  // Restore a saved timer on mount; a link from the plan (?plan=&unit=&chapter=&minutes=) pre-fills an idle timer.
  useEffect(() => {
    let restored: TimerState = initial;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) restored = { ...initial, ...JSON.parse(saved) };
    } catch {}
    const plan = params.get("plan");
    if (restored.phase === "idle" && (plan || params.get("unit"))) {
      const minutes = Number(params.get("minutes")) || restored.focusMin;
      restored = {
        ...restored,
        mode: minutes === 25 ? "25/5" : minutes === 50 ? "50/10" : "plan",
        focusMin: minutes,
        breakMin: minutes >= 45 ? 10 : 5,
        unitId: params.get("unit") ?? "",
        chapterId: params.get("chapter") ?? "",
        planItemId: plan,
      };
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring persisted timer on mount
    setState(restored);
  }, [params]);

  async function logFocus(state: TimerState, minutes: number, endedAt: Date) {
    if (!state.sessionId || !state.startedAt || minutes < 1) return;
    await queueSession({
      id: state.sessionId,
      unit_id: state.unitId || null,
      chapter_id: state.chapterId || null,
      mode: state.mode,
      focus_minutes: minutes,
      started_at: state.startedAt,
      ended_at: endedAt.toISOString(),
      plan_item_id: state.planItemId ?? null,
    });
    const unit = units.find((u) => u.id === state.unitId)?.name;
    setMessage(`Logged ${minutes} min${unit ? ` to ${unit}` : ""}.`);
    if (navigator.onLine) syncPending().catch(() => {});
  }

  // Tick, and move to the next phase when a block runs out
  const stateRef = useRef(s);
  const logRef = useRef(logFocus);
  const setRef = useRef(setS);
  useEffect(() => {
    stateRef.current = s;
    logRef.current = logFocus;
    setRef.current = setS;
  });
  useEffect(() => {
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      const cur = stateRef.current;
      if (!cur.endsAt || cur.remainingMs !== null || t < cur.endsAt) return;
      chime();
      if (cur.phase === "focus") {
        logRef.current(cur, cur.focusMin, new Date(cur.endsAt));
        clearActiveSession("study");
        setRef.current({ ...cur, phase: "break", sessionId: null, startedAt: null, planItemId: null, endsAt: cur.endsAt + cur.breakMin * 60_000 });
      } else {
        setRef.current({ ...cur, phase: "idle", endsAt: null });
      }
    }, 250);
    return () => clearInterval(id);
  }, []);

  const running = s.phase !== "idle";
  const paused = s.remainingMs !== null;
  const remaining = paused ? s.remainingMs! : s.endsAt ? Math.max(0, s.endsAt - now) : s.focusMin * 60_000;
  const total = (s.phase === "break" ? s.breakMin : s.focusMin) * 60_000;
  const progress = running ? 1 - remaining / total : 0;
  const mm = String(Math.floor(remaining / 60_000)).padStart(2, "0");
  const ss = String(Math.floor((remaining % 60_000) / 1000)).padStart(2, "0");

  function start() {
    setMessage(null);
    const t = Date.now();
    const endsAt = t + s.focusMin * 60_000;
    setS({ ...s, phase: "focus", sessionId: crypto.randomUUID(), startedAt: new Date(t).toISOString(), endsAt, remainingMs: null });
    setActiveSession({ kind: "study", detail: units.find((u) => u.id === s.unitId)?.name ?? null, lock: !!s.lock, endsAt });
  }

  /** End the focus block now, logging the minutes done. */
  function endFocus(reason?: string) {
    const cur = stateRef.current;
    if (cur.phase === "focus") {
      const left = cur.remainingMs ?? (cur.endsAt ? Math.max(0, cur.endsAt - Date.now()) : 0);
      const minutes = Math.floor((cur.focusMin * 60_000 - left) / 60_000);
      if (minutes >= 1) logFocus(cur, minutes, new Date());
      else setMessage("Stopped — under a minute, nothing logged.");
      clearActiveSession("study");
    }
    setS({ ...cur, phase: "idle", sessionId: null, startedAt: null, endsAt: null, remainingMs: null, planItemId: null });
    if (reason) setTimeout(() => setMessage((m) => `${reason} ${m ?? ""}`.trim()), 50);
  }

  function stop() {
    if (s.phase === "focus" && s.lock) {
      setAskPhrase(true);
      setPhrase("");
      return;
    }
    endFocus();
  }

  // Phone-down challenge (web): leaving the app for more than 20 s during focus breaks the session.
  const endRef = useRef(endFocus);
  useEffect(() => {
    endRef.current = endFocus;
  });
  useEffect(() => {
    if (!guard.phoneDown || s.phase !== "focus") return;
    let hiddenAt: number | null = null;
    const onVis = () => {
      if (document.hidden) hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > 20_000) endRef.current(`Phone-down challenge failed (away ${Math.round((Date.now() - hiddenAt) / 1000)} s).`);
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [guard.phoneDown, s.phase]);

  // If another device ends the session (e.g. Android phone-down challenge), stop here too.
  useEffect(() => {
    if (s.phase !== "focus") return;
    const id = setInterval(async () => {
      const cur = stateRef.current;
      if (cur.phase !== "focus" || !cur.startedAt || Date.now() - Date.parse(cur.startedAt) < 60_000 || !navigator.onLine) return;
      const { data } = await createClient().rpc("my_enforcement");
      const st = data as Enforcement | null;
      if (st && st.session?.kind !== "study") endRef.current("Session ended on another device.");
    }, 30_000);
    return () => clearInterval(id);
  }, [s.phase]);

  const pauseResume = () => {
    if (paused) {
      const endsAt = Date.now() + s.remainingMs!;
      setS({ ...s, endsAt, remainingMs: null });
      if (s.phase === "focus") setActiveSession({ kind: "study", lock: !!s.lock, endsAt });
    } else setS({ ...s, remainingMs: remaining, endsAt: null });
  };

  const unitChapters = chapters.filter((c) => c.unit_id === s.unitId);
  const unit = units.find((u) => u.id === s.unitId);
  const R = 120;
  const C = 2 * Math.PI * R;

  return (
    <div className="space-y-5">
      <div className="relative mx-auto aspect-square w-full max-w-xs">
        <svg viewBox="0 0 280 280" className="h-full w-full -rotate-90">
          <circle cx="140" cy="140" r={R} fill="none" strokeWidth="12" className="stroke-zinc-200 dark:stroke-zinc-800" />
          <circle cx="140" cy="140" r={R} fill="none" strokeWidth="12" strokeLinecap="round"
            stroke={s.phase === "break" ? "#10b981" : unit?.colour ?? "#4f46e5"}
            strokeDasharray={C} strokeDashoffset={C * (1 - progress)} style={{ transition: "stroke-dashoffset 0.25s linear" }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xs font-semibold tracking-widest text-zinc-500 uppercase">
            {s.phase === "idle" ? "Ready" : s.phase === "focus" ? (paused ? "Paused" : "Focus") : "Break"}
          </span>
          <span className="text-6xl font-bold tabular-nums" role="timer" aria-live="off">{mm}:{ss}</span>
          {unit && <span className="mt-1 max-w-[70%] truncate text-sm text-zinc-500">{unit.name}</span>}
          {s.planItemId && <span className="text-xs text-indigo-600 dark:text-indigo-400">From today&apos;s plan</span>}
        </div>
      </div>

      {!running ? (
        <>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Timer length">
            {presets.map((p) => (
              <button key={p.key} role="radio" aria-checked={s.mode === p.key}
                className={`btn px-1 ${s.mode === p.key ? "bg-indigo-600 text-white" : "border border-zinc-300 dark:border-zinc-700"}`}
                onClick={() => setS({ ...s, mode: p.key, focusMin: p.focus, breakMin: p.rest })}>
                {p.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="label" htmlFor="timer-unit">Unit</label>
              <select id="timer-unit" className="input" value={s.unitId} onChange={(e) => setS({ ...s, unitId: e.target.value, chapterId: "" })}>
                <option value="">General study</option>
                {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="timer-chapter">Chapter</label>
              <select id="timer-chapter" className="input" value={s.chapterId} disabled={!s.unitId} onChange={(e) => setS({ ...s, chapterId: e.target.value })}>
                <option value="">Any chapter</option>
                {unitChapters.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="h-5 w-5 accent-indigo-600" checked={!!s.lock} onChange={(e) => setS({ ...s, lock: e.target.checked })} />
            Lock mode — stopping early means typing a long sentence{guard.phoneDown ? "; leaving the app breaks the session" : ""}
          </label>
          <button className="btn-primary min-h-16 w-full text-lg" onClick={start}>Start {s.focusMin} min focus</button>
        </>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <button className="btn-secondary min-h-14" onClick={pauseResume} disabled={!!s.lock && s.phase === "focus"} title={s.lock ? "Pausing is off in lock mode" : undefined}>
            {s.lock && s.phase === "focus" ? "🔒 Locked" : paused ? "Resume" : "Pause"}
          </button>
          <button className="btn-secondary min-h-14 text-red-600" onClick={stop}>{s.phase === "break" ? "Skip break" : "Stop"}</button>
        </div>
      )}
      {askPhrase && (
        <div className="card space-y-2 border-red-300 dark:border-red-800">
          <p className="text-sm font-medium">Lock mode is on. To stop early, type this exactly:</p>
          <p className="rounded-lg bg-zinc-100 p-2 text-sm select-none dark:bg-zinc-800">{guard.lockPhrase}</p>
          <textarea className="input" rows={3} value={phrase} onChange={(e) => setPhrase(e.target.value)} onPaste={(e) => e.preventDefault()} aria-label="Lock phrase" />
          <div className="flex gap-2">
            <button className="btn flex-1 bg-red-600 text-white" disabled={phrase.trim() !== guard.lockPhrase.trim()} onClick={() => { setAskPhrase(false); endFocus(); }}>Stop session</button>
            <button className="btn-secondary flex-1" onClick={() => setAskPhrase(false)}>Keep studying</button>
          </div>
        </div>
      )}
      {running && <SawSomething compact />}
      {message && <p className="text-center text-sm text-emerald-600 dark:text-emerald-400">{message}</p>}
    </div>
  );
}
