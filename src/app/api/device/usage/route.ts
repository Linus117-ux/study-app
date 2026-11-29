import { anonClient, bearer, CORS, fromRpc, json } from "@/lib/device-api";

/** POST {minutes}: free-app minutes used (Android, from UsageStats). */
export async function POST(req: Request) {
  const token = bearer(req);
  if (!token) return json({ error: "missing_token" }, 401);
  const { minutes } = (await req.json().catch(() => ({}))) as { minutes?: number };
  const { data, error } = await anonClient().rpc("device_report_usage", { p_token: token, p_minutes: Math.round(Number(minutes)) });
  return fromRpc(data, error);
}
export const OPTIONS = () => new Response(null, { headers: CORS });
