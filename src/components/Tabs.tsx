"use client";

import { useState } from "react";

export function Tabs({ tabs }: { tabs: { key: string; label: string; content: React.ReactNode }[] }) {
  const [active, setActive] = useState(tabs[0].key);
  return (
    <div>
      <div role="tablist" className="mb-4 flex gap-1 rounded-xl bg-zinc-200/60 p-1 dark:bg-zinc-800/60">
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={active === t.key}
            onClick={() => setActive(t.key)}
            className={`min-h-9 flex-1 rounded-lg px-1.5 text-xs font-medium whitespace-nowrap sm:text-sm ${
              active === t.key ? "bg-white shadow-sm dark:bg-zinc-900" : "text-zinc-500"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.key} role="tabpanel" hidden={active !== t.key}>
          {t.content}
        </div>
      ))}
    </div>
  );
}
