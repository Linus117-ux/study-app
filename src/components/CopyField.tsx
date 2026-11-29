"use client";

import { useEffect, useState } from "react";

/** Shows an absolute URL for a path on this site, with a copy button. */
export function CopyField({ path }: { path: string }) {
  const [url, setUrl] = useState(path);
  const [copied, setCopied] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- origin is only known in the browser
  useEffect(() => setUrl(location.origin + path), [path]);
  return (
    <div className="flex gap-2">
      <input className="input text-xs" readOnly value={url} onFocus={(e) => e.target.select()} aria-label="Link" />
      <button
        className="btn-secondary shrink-0"
        onClick={async () => {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
