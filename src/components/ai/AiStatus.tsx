"use client";

import { useEffect, useState } from "react";

type Status = { configured: boolean; transcription: boolean; month: { input: number; output: number; calls: number; usd: number } };

/** Shows whether AI keys are set and this month's AI usage. */
export function AiStatus() {
  const [s, setS] = useState<Status | null>(null);
  useEffect(() => {
    fetch("/api/ai/status").then((r) => (r.ok ? r.json() : null)).then(setS).catch(() => {});
  }, []);
  if (!s) return null;
  return (
    <div className="card space-y-2 text-sm">
      <p className="label">AI</p>
      <p>
        Claude (cards, hints, solver, chat): {s.configured ? <b className="text-emerald-600">on</b> : <b className="text-amber-600">not set up</b>}
        {" · "}Transcription: {s.transcription ? <b className="text-emerald-600">on</b> : <b className="text-amber-600">not set up</b>}
      </p>
      {(!s.configured || !s.transcription) && (
        <p className="text-xs text-zinc-500">
          Add {!s.configured && <code>ANTHROPIC_API_KEY</code>}{!s.configured && !s.transcription && " and "}{!s.transcription && <code>OPENAI_API_KEY</code>} in
          Vercel → Project → Settings → Environment Variables, then redeploy.
        </p>
      )}
      <p className="text-xs text-zinc-500">
        This month: {s.month.calls} AI calls · {(s.month.input / 1000).toFixed(0)}k in / {(s.month.output / 1000).toFixed(0)}k out tokens · about ${s.month.usd.toFixed(2)}
      </p>
    </div>
  );
}
