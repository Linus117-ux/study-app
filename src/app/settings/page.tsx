import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, Skeleton } from "@/components/PageHeader";
import { SettingsForm } from "@/components/SettingsForm";
import { BlockingSettings } from "@/components/BlockingSettings";

export const metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" back="/" />
      <Suspense fallback={<Skeleton lines={3} />}>
        <SettingsLoader />
      </Suspense>
    </>
  );
}

async function SettingsLoader() {
  const supabase = await createClient();
  const [{ data: settings }, { data: claims }, { data: devices }] = await Promise.all([
    supabase.from("settings").select("*").maybeSingle(),
    supabase.auth.getClaims(),
    supabase.from("device_tokens").select("id, name, last_seen_at").order("created_at"),
  ]);
  return (
    <div className="space-y-5">
    <SettingsForm
      email={(claims?.claims.email as string | undefined) ?? ""}
      initial={{
        max_upload_mb: settings?.max_upload_mb ?? 50,
        pomodoro_focus_min: settings?.pomodoro_focus_min ?? 25,
        pomodoro_break_min: settings?.pomodoro_break_min ?? 5,
        daily_minutes: settings?.daily_minutes ?? 180,
        weekly_goal_hours: Number(settings?.weekly_goal_hours ?? 20),
        weekly_goal_chapters: settings?.weekly_goal_chapters ?? 4,
        creator_unlock_minutes: settings?.creator_unlock_minutes ?? 120,
        channel_daily_min: settings?.channel_daily_min ?? 60,
        research_cap_min: settings?.research_cap_min ?? 25,
        exam_week_channel_min: settings?.exam_week_channel_min ?? 15,
      }}
      editDays={settings?.edit_days ?? [3, 6]}
      youtubeChannelId={settings?.youtube_channel_id ?? ""}
    />
    {settings && (
      <BlockingSettings
        devices={devices ?? []}
        initial={{
          blocking_mode: settings.blocking_mode as "off" | "warn" | "block",
          blocked_sites: settings.blocked_sites,
          allowed_sites: settings.allowed_sites,
          blocked_apps: settings.blocked_apps,
          earn_minutes_per_hour: settings.earn_minutes_per_hour,
          bedtime_start: settings.bedtime_start,
          bedtime_end: settings.bedtime_end,
          exam_bedtime_start: settings.exam_bedtime_start,
          lock_phrase: settings.lock_phrase,
          phone_down_challenge: settings.phone_down_challenge,
          auto_dnd: settings.auto_dnd,
        }}
      />
    )}
    </div>
  );
}
