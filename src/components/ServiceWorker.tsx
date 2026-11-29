"use client";

import { useEffect } from "react";
import { syncPending } from "@/lib/offline";

/** Registers the service worker and uploads queued offline work whenever the device is online. */
export function ServiceWorker() {
  useEffect(() => {
    // Lets the server show dates in the device's time zone.
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && !document.cookie.includes(`tz=${encodeURIComponent(tz)}`)) {
      document.cookie = `tz=${encodeURIComponent(tz)}; path=/; max-age=31536000; samesite=lax`;
    }
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
      // Once per app launch while signed in, refresh the pages kept for offline use.
      if (location.pathname !== "/login" && !sessionStorage.getItem("precached")) {
        navigator.serviceWorker.ready.then((reg) => {
          reg.active?.postMessage({ type: "precache" });
          sessionStorage.setItem("precached", "1");
        });
      }
    }
    const sync = () => navigator.onLine && syncPending().catch(() => {});
    sync();
    window.addEventListener("online", sync);
    return () => window.removeEventListener("online", sync);
  }, []);
  return null;
}
