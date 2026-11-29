import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { requestClock } from "@/lib/request";
import type { Enforcement } from "@/lib/active-session";
import { PageHeader, Skeleton } from "@/components/PageHeader";
import { FocusControl } from "@/components/FocusControl";

export const metadata = { title: "Focus control" };

export default function FocusPage() {
  return (
    <>
      <PageHeader title="Focus control" back="/" subtitle="What's blocked on your laptop and phone right now." />
      <Suspense fallback={<Skeleton lines={3} />}>
        <Loader />
      </Suspense>
    </>
  );
}

async function Loader() {
  const supabase = await createClient();
  const { today } = await requestClock();
  const [{ data }, { data: devices }] = await Promise.all([
    supabase.rpc("my_enforcement"),
    supabase.from("device_tokens").select("id, name, last_seen_at").order("created_at"),
  ]);
  return (
    <div className="space-y-4">
      {data ? <FocusControl state={data as unknown as Enforcement} today={today} /> : <p className="card text-sm">Settings not found.</p>}
      <section className="card space-y-2 text-sm">
        <p className="font-medium">Connected devices</p>
        {(devices ?? []).length === 0 ? (
          <p className="text-zinc-500">None yet. Blocking needs the Chrome extension on your laptop and the Android app on your phone.</p>
        ) : (
          <ul className="space-y-1">{(devices ?? []).map((d) => <li key={d.id} className="flex justify-between"><span>{d.name}</span><span className="text-zinc-500">{d.last_seen_at ? `seen ${new Date(d.last_seen_at).toLocaleString()}` : "never connected"}</span></li>)}</ul>
        )}
        <Link href="/settings#devices" className="btn-secondary w-full">Connect a device / blocking settings</Link>
      </section>
    </div>
  );
}
