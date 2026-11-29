"use client";

import { createClient } from "@/lib/supabase/client";

/** Tell every device (extension, Android app) that a session is running. Fails quietly offline. */
export async function setActiveSession(s: { kind: "study" | "channel" | "free"; detail?: string | null; lock?: boolean; endsAt: number }) {
  try {
    const supabase = createClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) return;
    await supabase.from("active_sessions").upsert({
      user_id: data.user.id,
      kind: s.kind,
      detail: s.detail ?? null,
      lock: s.lock ?? false,
      started_at: new Date().toISOString(),
      ends_at: new Date(s.endsAt).toISOString(),
      broken_at: null,
    });
  } catch {}
}

export async function clearActiveSession(kind?: "study" | "channel" | "free") {
  try {
    const supabase = createClient();
    const q = supabase.from("active_sessions").delete().not("user_id", "is", null);
    await (kind ? q.eq("kind", kind) : q);
  } catch {}
}

export type Enforcement = {
  mode: "focus" | "bedtime" | "channel_window" | "free_time" | "default";
  enforce: "off" | "warn" | "block";
  block: boolean;
  until: string | null;
  message: string;
  balance_minutes: number;
  earned_minutes: number;
  used_minutes: number;
  study_minutes_today: number;
  bedtime: { start: string; end: string; active: boolean };
  session: { kind: string; detail: string | null; lock: boolean; started_at: string; ends_at: string } | null;
};
