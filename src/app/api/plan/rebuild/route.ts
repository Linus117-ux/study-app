import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requestClock } from "@/lib/request";
import { ensureTodayPlan } from "@/lib/plan-server";

// Replace today's untouched plan items with a fresh plan (catch-up mode).
export async function POST() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const { now, today } = await requestClock();
  await ensureTodayPlan(supabase, today, now.toISOString(), true);
  return NextResponse.json({ ok: true });
}
