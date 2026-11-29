"use client";

import { useRef, useState } from "react";
import { MathText } from "../MathText";

type Msg = { role: "user" | "assistant"; content: string };

/** Chat that answers only from this chapter's (or unit's) notes. */
export function NotesChat({ chapterId, unitId }: { chapterId?: string; unitId?: string }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const q = input.trim();
    if (!q || busy) return;
    const next: Msg[] = [...messages, { role: "user", content: q }];
    setMessages([...next, { role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chapterId, unitId, messages: next }),
      });
      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({ error: "Request failed" }));
        setMessages([...next, { role: "assistant", content: `⚠️ ${err.error}` }]);
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let text = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
        setMessages([...next, { role: "assistant", content: text }]);
        end.current?.scrollIntoView({ block: "nearest" });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <ul className="space-y-2">
        {messages.length === 0 && (
          <li className="text-sm text-zinc-500">Ask anything about this material, e.g. “What’s the difference between IS and LM?” Answers come only from your notes, cards and questions.</li>
        )}
        {messages.map((m, i) => (
          <li key={i} className={`rounded-2xl px-3 py-2 text-sm ${m.role === "user" ? "ml-8 bg-indigo-600 text-white" : "mr-4 bg-zinc-100 dark:bg-zinc-800"}`}>
            {m.role === "assistant" ? <MathText text={m.content || "…"} /> : m.content}
          </li>
        ))}
      </ul>
      <div ref={end} />
      <form onSubmit={send} className="flex gap-2">
        <input className="input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask your notes…" aria-label="Question for your notes" />
        <button className="btn-primary shrink-0" disabled={busy || !input.trim()}>{busy ? "…" : "Ask"}</button>
      </form>
    </div>
  );
}
