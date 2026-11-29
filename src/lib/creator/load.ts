import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import type { Clip, Template } from "@/components/creator/ClipEditor";

export async function loadClips(supabase: SupabaseClient<Database>): Promise<{ clips: Clip[]; templates: Template[] }> {
  const [clips, templates] = await Promise.all([
    supabase.from("clips").select("*, source:creator_sources(url, creator_name, credit_line, permission)").order("position").order("created_at", { ascending: false }),
    supabase.from("creator_templates").select("id, kind, name, body").order("kind").order("name"),
  ]);
  return {
    clips: (clips.data ?? []).map((c) => ({ ...c, platforms: (c.platforms ?? {}) as Clip["platforms"] })) as Clip[],
    templates: templates.data ?? [],
  };
}
