import Link from "next/link";

export const metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center text-center">
      <h1 className="text-2xl font-bold">You&apos;re offline</h1>
      <p className="mt-2 max-w-sm text-zinc-500">
        This page needs a connection. Flashcard review and the timer still work offline, and your progress syncs when you&apos;re back online.
      </p>
      <Link href="/review" className="btn-primary mt-6">Review flashcards</Link>
    </div>
  );
}
