import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requestClock } from "@/lib/request";

type Video = { id: string; title: string; publishedAt: string; views: number; likes: number; comments: number };

/**
 * Channel stats from the YouTube Data API (needs YOUTUBE_API_KEY and your channel ID in Settings).
 * Saves one snapshot a day for growth charts. Watch time needs the YouTube Analytics API (OAuth),
 * which an API key can't read, so it isn't included.
 */
export async function GET() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const { data: settings } = await supabase.from("settings").select("youtube_channel_id").maybeSingle();
  const channelId = settings?.youtube_channel_id;
  const mock = process.env.AI_MOCK === "1" || process.env.YT_MOCK === "1";
  const key = process.env.YOUTUBE_API_KEY;
  if (!channelId) return NextResponse.json({ error: "Add your YouTube channel ID in Settings → Channel.", code: "no_channel" }, { status: 400 });
  if (!key && !mock) return NextResponse.json({ error: "Add YOUTUBE_API_KEY to the app's environment variables (Vercel → Settings → Environment Variables).", code: "not_configured" }, { status: 503 });

  let channel: { title: string; subscribers: number; views: number; videos: number };
  let videos: Video[];
  if (mock) {
    channel = { title: "GTA VI Clips", subscribers: 1240, views: 381000, videos: 64 };
    videos = [
      { id: "vid1", title: "GTA 6 trailer 3 breakdown", publishedAt: new Date().toISOString(), views: 52000, likes: 2100, comments: 340 },
      { id: "vid2", title: "Leaked map size compared", publishedAt: new Date().toISOString(), views: 18000, likes: 900, comments: 120 },
    ];
  } else {
    const api = (path: string, params: Record<string, string>) =>
      fetch(`https://www.googleapis.com/youtube/v3/${path}?${new URLSearchParams({ ...params, key: key! })}`, { cache: "no-store" }).then(async (r) => {
        if (!r.ok) throw new Error(`YouTube API ${r.status}: ${(await r.text()).slice(0, 200)}`);
        return r.json();
      });
    try {
      const ch = await api("channels", { part: "snippet,statistics,contentDetails", id: channelId });
      const c = ch.items?.[0];
      if (!c) return NextResponse.json({ error: "Channel not found. Check the channel ID (starts with UC…)." }, { status: 404 });
      channel = {
        title: c.snippet.title,
        subscribers: Number(c.statistics.subscriberCount ?? 0),
        views: Number(c.statistics.viewCount ?? 0),
        videos: Number(c.statistics.videoCount ?? 0),
      };
      const uploads = c.contentDetails.relatedPlaylists.uploads;
      const items = await api("playlistItems", { part: "contentDetails", playlistId: uploads, maxResults: "50" });
      const ids: string[] = (items.items ?? []).map((i: { contentDetails: { videoId: string } }) => i.contentDetails.videoId);
      const vs = ids.length ? await api("videos", { part: "snippet,statistics", id: ids.join(",") }) : { items: [] };
      videos = (vs.items ?? []).map((v: { id: string; snippet: { title: string; publishedAt: string }; statistics: Record<string, string> }) => ({
        id: v.id,
        title: v.snippet.title,
        publishedAt: v.snippet.publishedAt,
        views: Number(v.statistics.viewCount ?? 0),
        likes: Number(v.statistics.likeCount ?? 0),
        comments: Number(v.statistics.commentCount ?? 0),
      }));
    } catch (e) {
      return NextResponse.json({ error: (e as Error).message }, { status: 502 });
    }
  }

  const { today } = await requestClock();
  await supabase.from("channel_stats").upsert({ day: today, subscribers: channel.subscribers, views: channel.views, videos: channel.videos }, { onConflict: "user_id,day" });
  const { data: history } = await supabase.from("channel_stats").select("day, subscribers, views, videos").order("day", { ascending: false }).limit(60);
  return NextResponse.json({ channel, videos, history: history ?? [] });
}
