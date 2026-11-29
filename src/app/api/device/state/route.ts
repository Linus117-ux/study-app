import { anonClient, bearer, CORS, fromRpc, json } from "@/lib/device-api";

/** GET with "Authorization: Bearer <device token>": what is blocked right now. */
export async function GET(req: Request) {
  const token = bearer(req);
  if (!token) return json({ error: "missing_token" }, 401);
  const { data, error } = await anonClient().rpc("device_state", { p_token: token });
  return fromRpc(data, error);
}
export const OPTIONS = () => new Response(null, { headers: CORS });
