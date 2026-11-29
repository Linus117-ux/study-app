"use client";

import { useEffect, useState } from "react";
import { Plot } from "../tools/Plot";

type Data = {
  channel: { title: string; subscribers: number; views: number; videos: number };
  videos: { id: string; title: string; publishedAt: string; views: number; likes: number; comments: number }[];
  history: { day: string; subscribers: number | null; views: number | null }[];
};

const n = (v: number) => v.toLocaleString();

/** YouTube stats, growth over time, and which clip types perform best. */
export function ChannelStats({ clipTypes }: { clipTypes: Record<string, string> }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    fetch("/api/creator/youtube").then(async (r) => {
      const j = await r.json();
      if (!r.ok) setError(j.error);
      else setData(j);
    }).catch(() => setError("Couldn't load stats."));
  }, []);
  if (error) return <p className="card text-sm text-amber-700 dark:text-amber-400">{error}</p>;
  if (!data) return <p className="text-sm text-zinc-500">Loading YouTube stats…</p>;

  const hist = [...data.history].reverse().filter((h) => h.subscribers !== null);
  const byType = new Map<string, { views: number; count: number }>();
  for (const v of data.videos) {
    const t = clipTypes[v.id];
    if (!t) continue;
    const x = byType.get(t) ?? { views: 0, count: 0 };
    byType.set(t, { views: x.views + v.views, count: x.count + 1 });
  }
  const types = [...byType.entries()].map(([t, x]) => ({ t, avg: x.views / x.count, count: x.count })).sort((a, b) => b.avg - a.avg);
  return (
    <div className="space-y-4">
      <section className="grid grid-cols-3 gap-2 text-center">
        <div className="card px-1 py-3"><p className="text-xl font-bold">{n(data.channel.subscribers)}</p><p className="text-[11px] text-zinc-500">subscribers</p></div>
        <div className="card px-1 py-3"><p className="text-xl font-bold">{n(data.channel.views)}</p><p className="text-[11px] text-zinc-500">total views</p></div>
        <div className="card px-1 py-3"><p className="text-xl font-bold">{n(data.channel.videos)}</p><p className="text-[11px] text-zinc-500">videos</p></div>
      </section>
      {hist.length > 1 && (
        <Plot x={[0, hist.length - 1]} y={[Math.min(...hist.map((h) => h.subscribers!)) * 0.98, Math.max(...hist.map((h) => h.subscribers!)) * 1.02]}
          lines={[{ points: hist.map((h, i) => [i, h.subscribers!]), colour: "#c026d3", label: "Subscribers" }]} ariaLabel="Subscriber growth" />
      )}
      <section>
        <h2 className="mb-2 text-sm font-semibold text-zinc-500">Top clips by type (avg views)</h2>
        {types.length === 0 ? (
          <p className="card text-sm text-zinc-500">Add the YouTube video ID to posted clips to see which types do best.</p>
        ) : (
          <ul className="card space-y-1 text-sm">{types.map((x) => <li key={x.t} className="flex justify-between"><span className="capitalize">{x.t} ({x.count})</span><b>{n(Math.round(x.avg))}</b></li>)}</ul>
        )}
      </section>
      <section>
        <h2 className="mb-2 text-sm font-semibold text-zinc-500">Recent uploads</h2>
        <ul className="card divide-y divide-zinc-100 p-0 text-sm dark:divide-zinc-800">
          {[...data.videos].sort((a, b) => b.views - a.views).slice(0, 15).map((v) => (
            <li key={v.id} className="flex items-center gap-2 px-3 py-2">
              <a className="min-w-0 flex-1 truncate" href={`https://youtube.com/watch?v=${v.id}`} target="_blank" rel="noopener noreferrer">{v.title}</a>
              {clipTypes[v.id] && <span className="chip bg-zinc-100 dark:bg-zinc-800">{clipTypes[v.id]}</span>}
              <span className="tabular-nums">{n(v.views)}</span>
            </li>
          ))}
        </ul>
      </section>
      <p className="text-xs text-zinc-500">Watch time needs YouTube Studio or the YouTube Analytics API (sign-in with Google), which an API key can&apos;t read.</p>
    </div>
  );
}
