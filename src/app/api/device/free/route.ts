import { anonClient, bearer, CORS, fromRpc, json } from "@/lib/device-api";

/** POST {minutes}: spend earned minutes as free time (from the Android block screen). */
export async function POST(req: Request) {
  const token = bearer(req);
  if (!token) return json({ error: "missing_token" }, 401);
  const { minutes } = (await req.json().catch(() => ({}))) as { minutes?: number };
  const { data, error } = await anonClient().rpc("device_start_free_time", { p_token: token, p_minutes: Math.round(Number(minutes)) });
  if (data && typeof data === "object" && "error" in data && (data as { error: string }).error !== "invalid_token") return json(data, 400);
  return fromRpc(data, error);
}
export const OPTIONS = () => new Response(null, { headers: CORS });
