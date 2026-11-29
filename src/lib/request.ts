import { cookies } from "next/headers";
import { connection } from "next/server";
import { localDate } from "./dates";

/** The user's time zone (set as a cookie by the browser) and today's date in it. */
export async function requestClock() {
  await connection();
  const tz = (await cookies()).get("tz")?.value;
  let timeZone = "UTC";
  try {
    if (tz) {
      new Intl.DateTimeFormat("en", { timeZone: tz });
      timeZone = tz;
    }
  } catch {}
  const now = new Date();
  return { now, timeZone, today: localDate(now, timeZone) };
}
