import { anonClient, bearer, CORS, fromRpc, json } from "@/lib/device-api";

/** POST: the phone-down challenge was failed (phone picked up during a focus session). */
export async function POST(req: Request) {
  const token = bearer(req);
  if (!token) return json({ error: "missing_token" }, 401);
  const { data, error } = await anonClient().rpc("device_break_session", { p_token: token });
  return fromRpc(data, error);
}
export const OPTIONS = () => new Response(null, { headers: CORS });
