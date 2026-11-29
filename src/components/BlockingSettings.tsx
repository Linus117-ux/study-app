"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";

type B = {
  blocking_mode: "off" | "warn" | "block";
  blocked_sites: string[];
  allowed_sites: string[];
  blocked_apps: string[];
  earn_minutes_per_hour: number;
  bedtime_start: string;
  bedtime_end: string;
  exam_bedtime_start: string;
  lock_phrase: string;
  phone_down_challenge: boolean;
  auto_dnd: boolean;
};
type Device = { id: string; name: string; last_seen_at: string | null };

const lines = (v: string) => v.split(/[\n,]+/).map((x) => x.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "")).filter(Boolean);

async function sha256Hex(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function BlockingSettings({ initial, devices }: { initial: B; devices: Device[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [b, setB] = useState(initial);
  const [sites, setSites] = useState(initial.blocked_sites.join("\n"));
  const [allowed, setAllowed] = useState(initial.allowed_sites.join("\n"));
  const [apps, setApps] = useState(initial.blocked_apps.join("\n"));
  const [msg, setMsg] = useState<string | null>(null);
  const [newDevice, setNewDevice] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const supabase = createClient();

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const { data } = await supabase.auth.getUser();
      const { error } = await supabase
        .from("settings")
        .update({ ...b, blocked_sites: lines(sites), allowed_sites: lines(allowed), blocked_apps: apps.split(/[\n,]+/).map((x) => x.trim()).filter(Boolean) })
        .eq("user_id", data.user!.id);
      setMsg(error ? error.message : "Saved.");
      router.refresh();
    });
  };

  const addDevice = () =>
    start(async () => {
      const bytes = crypto.getRandomValues(new Uint8Array(32));
      const t = btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
      const { error } = await supabase.from("device_tokens").insert({ name: newDevice.trim() || "Device", token_hash: await sha256Hex(t) });
      if (error) return setMsg(error.message);
      setToken(t);
      setNewDevice("");
      router.refresh();
    });

  return (
    <div className="space-y-4">
      <form onSubmit={save} className="card space-y-3">
        <p className="label">Blocking</p>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Blocking mode">
          {(["off", "warn", "block"] as const).map((m) => (
            <button type="button" key={m} role="radio" aria-checked={b.blocking_mode === m} onClick={() => setB({ ...b, blocking_mode: m })}
              className={`btn ${b.blocking_mode === m ? "bg-indigo-600 text-white" : "border border-zinc-300 dark:border-zinc-700"}`}>
              {m === "off" ? "Off" : m === "warn" ? "Warnings" : "Hard block"}
            </button>
          ))}
        </div>
        <p className="text-xs text-zinc-500">Start with warnings and streaks; switch to hard blocking once the routine sticks.</p>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="label" htmlFor="bl-sites">Blocked sites</label>
            <textarea id="bl-sites" className="input font-mono text-xs" rows={5} value={sites} onChange={(e) => setSites(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="bl-allowed">Always allowed</label>
            <textarea id="bl-allowed" className="input font-mono text-xs" rows={5} value={allowed} onChange={(e) => setAllowed(e.target.value)} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="bl-apps">Blocked Android apps (package names)</label>
          <textarea id="bl-apps" className="input font-mono text-xs" rows={4} value={apps} onChange={(e) => setApps(e.target.value)} />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div><label className="label" htmlFor="bl-earn">Earn (min/h)</label><input id="bl-earn" className="input" type="number" min={0} max={60} value={b.earn_minutes_per_hour} onChange={(e) => setB({ ...b, earn_minutes_per_hour: Number(e.target.value) })} /></div>
          <div><label className="label" htmlFor="bl-bed">Bedtime</label><input id="bl-bed" className="input" type="time" value={b.bedtime_start.slice(0, 5)} onChange={(e) => setB({ ...b, bedtime_start: e.target.value })} /></div>
          <div><label className="label" htmlFor="bl-wake">Until</label><input id="bl-wake" className="input" type="time" value={b.bedtime_end.slice(0, 5)} onChange={(e) => setB({ ...b, bedtime_end: e.target.value })} /></div>
        </div>
        <div><label className="label" htmlFor="bl-exambed">Exam-week bedtime (stricter)</label><input id="bl-exambed" className="input w-32" type="time" value={b.exam_bedtime_start.slice(0, 5)} onChange={(e) => setB({ ...b, exam_bedtime_start: e.target.value })} /></div>
        <div><label className="label" htmlFor="bl-phrase">Lock phrase (typed to stop a locked session early)</label><textarea id="bl-phrase" className="input" rows={2} value={b.lock_phrase} onChange={(e) => setB({ ...b, lock_phrase: e.target.value })} /></div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5 accent-indigo-600" checked={b.phone_down_challenge} onChange={(e) => setB({ ...b, phone_down_challenge: e.target.checked })} /> Phone-down challenge (picking up the phone / leaving the app breaks the session)</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5 accent-indigo-600" checked={b.auto_dnd} onChange={(e) => setB({ ...b, auto_dnd: e.target.checked })} /> Do Not Disturb during sessions (Android app)</label>
        <button className="btn-primary w-full" disabled={pending}>Save blocking settings</button>
        {msg && <p className="text-sm text-zinc-500">{msg}</p>}
      </form>

      <div id="devices" className="card space-y-2">
        <p className="label">Devices</p>
        <p className="text-xs text-zinc-500">Each device (Chrome extension, Android app) gets its own token. Paste it into the device once; revoke it here any time.</p>
        <ul className="space-y-1 text-sm">
          {devices.map((d) => (
            <li key={d.id} className="flex items-center justify-between gap-2">
              <span>{d.name} <span className="text-xs text-zinc-500">{d.last_seen_at ? `· seen ${new Date(d.last_seen_at).toLocaleString()}` : "· not connected yet"}</span></span>
              <button className="btn-icon text-xs text-red-600" disabled={pending} onClick={() => start(async () => { await supabase.from("device_tokens").delete().eq("id", d.id); router.refresh(); })}>Revoke</button>
            </li>
          ))}
        </ul>
        <div className="flex gap-2">
          <input className="input" placeholder="Device name, e.g. Laptop Chrome" value={newDevice} onChange={(e) => setNewDevice(e.target.value)} aria-label="Device name" />
          <button className="btn-secondary shrink-0" disabled={pending} onClick={addDevice}>Create token</button>
        </div>
        {token && (
          <div className="rounded-xl bg-amber-50 p-3 text-sm dark:bg-amber-500/10">
            <p className="font-medium">Copy this token now — it won&apos;t be shown again:</p>
            <input className="input mt-1 font-mono text-xs" readOnly value={token} onFocus={(e) => e.target.select()} aria-label="Device token" />
            <p className="mt-1 text-xs text-zinc-500">App address for the device: {typeof location !== "undefined" ? location.origin : ""}</p>
          </div>
        )}
      </div>
    </div>
  );
}
