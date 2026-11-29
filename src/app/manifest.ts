import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Study — Units, Focus & Practice",
    short_name: "Study",
    description: "Revision planner, flashcards and practice for all my units.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#09090b",
    theme_color: "#4f46e5",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    // Lets "Share → Study" from YouTube, X, Reddit etc. drop links into the channel inbox
    share_target: { action: "/creator/share", method: "GET", params: { title: "title", text: "text", url: "url" } },
    shortcuts: [
      { name: "Review flashcards", url: "/review" },
      { name: "Start session", url: "/timer" },
    ],
  };
}
