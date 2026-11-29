"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { createClient } from "@/lib/supabase/client";

export function FileActions({
  id,
  storagePath,
  href,
  isLink,
  back,
}: {
  id: string;
  storagePath: string | null;
  href: string | null;
  isLink: boolean;
  back: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();

  function remove() {
    if (!confirm("Delete this file? This cannot be undone.")) return;
    start(async () => {
      const supabase = createClient();
      if (storagePath) await supabase.storage.from("study-files").remove([storagePath]);
      await supabase.from("files").delete().eq("id", id);
      router.replace(back);
      router.refresh();
    });
  }

  return (
    <div className="flex gap-2">
      {href && (
        <a href={href} target="_blank" rel="noopener noreferrer" className="btn-primary flex-1">
          {isLink ? "Open link" : "Open / download"}
        </a>
      )}
      <button className="btn-secondary text-red-600" onClick={remove} disabled={pending}>Delete</button>
    </div>
  );
}
