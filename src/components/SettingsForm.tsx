"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { db } from "@/lib/offline";
import { AiStatus } from "./ai/AiStatus";

type Values = {
  max_upload_mb: number;
  pomodoro_focus_min: number;
  pomodoro_break_min: number;
  daily_minutes: number;
  weekly_goal_hours: number;
  weekly_goal_chapters: number;
};
type Theme = "system" | "light" | "dark";

function applyTheme(t: Theme) {
  if (t === "system") localStorage.removeItem("theme");
  else localStorage.setItem("theme", t);
  const dark = t === "dark" || (t === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
}

export function SettingsForm({ email, initial }: { email: string; initial: Values }) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [theme, setTheme] = useState<Theme>("system");
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read saved theme after hydration
    setTheme((localStorage.getItem("theme") as Theme) ?? "system");
  }, []);

  function save(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();
      const { error } = await supabase.from("settings").upsert({ user_id: data.user!.id, ...values });
      setMessage(error ? error.message : "Saved.");
      router.refresh();
    });
  }

  async function signOut() {
    await createClient().auth.signOut();
    // Remove this account's offline copy from the device
    const d = await db();
    await Promise.all([d.clear("cards"), d.clear("meta")]);
    localStorage.removeItem("focus-timer");
    window.location.replace("/login");
  }

  const num = (key: keyof Values, label: string, min: number, max: number, suffix: string) => (
    <div>
      <label className="label" htmlFor={`set-${key}`}>{label}</label>
      <div className="flex items-center gap-2">
        <input id={`set-${key}`} className="input" type="number" inputMode="numeric" min={min} max={max} required
          value={values[key]} onChange={(e) => setValues({ ...values, [key]: Number(e.target.value) })} />
        <span className="shrink-0 text-sm text-zinc-500">{suffix}</span>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <form onSubmit={save} className="card space-y-4">
        <p className="label">Planner and goals</p>
        {num("daily_minutes", "Study time per day (planner)", 0, 960, "min")}
        <div className="grid grid-cols-2 gap-3">
          {num("weekly_goal_hours", "Weekly goal", 0, 100, "hours")}
          {num("weekly_goal_chapters", "Chapters improved", 0, 50, "/ week")}
        </div>
        <p className="label pt-2">Uploads and timer</p>
        {num("max_upload_mb", "Max size per uploaded file", 1, 5000, "MB")}
        <p className="-mt-2 text-xs text-zinc-500">Supabase&apos;s free plan caps files at 50 MB, whatever you set here.</p>
        <div className="grid grid-cols-2 gap-3">
          {num("pomodoro_focus_min", "Custom focus", 1, 240, "min")}
          {num("pomodoro_break_min", "Custom break", 1, 60, "min")}
        </div>
        <button className="btn-primary w-full" disabled={pending}>Save</button>
        {message && <p className="text-sm text-zinc-500">{message}</p>}
      </form>

      <AiStatus />

      <div className="card space-y-2">
        <p className="label">Theme</p>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Theme">
          {(["system", "light", "dark"] as Theme[]).map((t) => (
            <button key={t} role="radio" aria-checked={theme === t}
              className={`btn capitalize ${theme === t ? "bg-indigo-600 text-white" : "border border-zinc-300 dark:border-zinc-700"}`}
              onClick={() => { setTheme(t); applyTheme(t); }}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="card flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="label">Signed in as</p>
          <p className="truncate text-sm">{email}</p>
        </div>
        <button className="btn-secondary shrink-0" onClick={signOut}>Sign out</button>
      </div>
    </div>
  );
}
