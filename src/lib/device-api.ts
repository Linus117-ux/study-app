import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { SUPABASE_KEY, SUPABASE_URL } from "./supabase/env";

export const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
  "Cache-Control": "no-store",
};

/** Anonymous client: device calls are authorised by the device token inside SQL functions. */
export const anonClient = () => createClient<Database>(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });

export function bearer(req: Request): string | null {
  const h = req.headers.get("authorization");
  return h?.toLowerCase().startsWith("bearer ") ? h.slice(7).trim() : null;
}

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
}

export function fromRpc(data: unknown, error: { message: string } | null) {
  if (error) return json({ error: error.message }, 500);
  if (data && typeof data === "object" && "error" in data) return json(data, 401);
  return json(data);
}
