"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { clearActiveSession, setActiveSession, type Enforcement } from "@/lib/active-session";

const MODE_LABEL: Record<Enforcement["mode"], string> = {
  focus: "Focus session",
  bedtime: "Bedtime lock",
  channel_window: "Channel window",
  free_time: "Free time",
  default: "Study mode",
};

/** Current blocking state across devices, and spending earned screen time. */
export function FocusControl({ state, today }: { state: Enforcement; today: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [minutes, setMinutes] = useState(Math.min(15, state.balance_minutes) || 0);

  const startFree = () =>
    start(async () => {
      const supabase = createClient();
      await supabase.from("screen_time_usage").insert({ day: today, minutes, source: "web" });
      await setActiveSession({ kind: "free", endsAt: Date.now() + minutes * 60_000 });
      router.refresh();
    });

  return (
    <div className="space-y-4">
      <div className={`rounded-3xl p-5 text-white ${state.block ? "bg-zinc-800" : "bg-emerald-600"}`}>
        <p className="text-xs tracking-widest uppercase opacity-80">{MODE_LABEL[state.mode]} · {state.enforce === "off" ? "blocking off" : state.enforce === "warn" ? "warnings only" : "hard blocking"}</p>
        <p className="mt-1 text-lg font-semibold">{state.block ? "Distractions blocked" : "Distractions allowed"}</p>
        <p className="text-sm opacity-90">{state.message}</p>
        {state.until && <p className="mt-1 text-xs opacity-80">Until {new Date(state.until).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}</p>}
      </div>

      <section className="grid grid-cols-3 gap-2 text-center">
        <div className="card px-1 py-3"><p className="text-2xl font-bold">{state.study_minutes_today}</p><p className="text-[11px] text-zinc-500">study min today</p></div>
        <div className="card px-1 py-3"><p className="text-2xl font-bold">{state.earned_minutes}</p><p className="text-[11px] text-zinc-500">free min earned</p></div>
        <div className="card px-1 py-3"><p className="text-2xl font-bold text-emerald-600">{state.balance_minutes}</p><p className="text-[11px] text-zinc-500">left to spend</p></div>
      </section>

      {state.mode === "free_time" ? (
        <button className="btn-secondary w-full" disabled={pending} onClick={() => start(async () => { await clearActiveSession("free"); router.refresh(); })}>End free time now</button>
      ) : state.mode === "default" ? (
        <div className="card space-y-2">
          <p className="text-sm font-medium">Spend earned screen time</p>
          {state.balance_minutes > 0 ? (
            <div className="flex gap-2">
              <input className="input w-24" type="number" min={1} max={state.balance_minutes} value={minutes} onChange={(e) => setMinutes(Math.max(1, Math.min(state.balance_minutes, Number(e.target.value))))} aria-label="Free minutes" />
              <button className="btn-primary flex-1" disabled={pending || minutes < 1} onClick={startFree}>Unlock apps for {minutes} min</button>
            </div>
          ) : (
            <p className="text-sm text-zinc-500">Nothing earned yet today. Every hour of study earns free minutes (set the rate in Settings).</p>
          )}
        </div>
      ) : null}

      <div className="card space-y-1 text-sm">
        <p className="font-medium">Bedtime lock</p>
        <p className="text-zinc-500">{state.bedtime.start.slice(0, 5)} – {state.bedtime.end.slice(0, 5)}{state.bedtime.active ? " · active now" : ""}</p>
      </div>
    </div>
  );
}
