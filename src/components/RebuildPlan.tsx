"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function RebuildPlan() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      className="btn-secondary"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await fetch("/api/plan/rebuild", { method: "POST" });
          router.refresh();
        })
      }
    >
      {pending ? "Rebuilding…" : "Rebuild today"}
    </button>
  );
}
