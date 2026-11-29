"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { BooksIcon, CardsIcon, HomeIcon, TargetIcon, TimerIcon } from "./icons";

const ITEMS = [
  { href: "/", label: "Home", Icon: HomeIcon },
  { href: "/units", label: "Units", Icon: BooksIcon },
  { href: "/review", label: "Review", Icon: CardsIcon },
  { href: "/mistakes", label: "Mistakes", Icon: TargetIcon },
  { href: "/timer", label: "Timer", Icon: TimerIcon },
];

/** Bottom tab bar. Wrapped in Suspense by the layout; the fallback renders without an active tab. */
export function BottomNav() {
  return (
    <Suspense fallback={<NavBar path={null} />}>
      <CurrentNav />
    </Suspense>
  );
}

function CurrentNav() {
  const path = usePathname();
  if (path === "/login" || path.startsWith("/auth")) return null;
  return <NavBar path={path} />;
}

function NavBar({ path }: { path: string | null }) {
  const active = (href: string) =>
    path !== null &&
    (href === "/" ? path === "/" : path.startsWith(href) || (href === "/units" && path.startsWith("/chapters")));

  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-zinc-200 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90">
      <ul className="mx-auto flex max-w-2xl">
        {ITEMS.map(({ href, label, Icon }) => (
          <li key={href} className="flex-1">
            <Link
              href={href}
              className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
                active(href) ? "text-indigo-600 dark:text-indigo-400" : "text-zinc-500"
              }`}
            >
              <Icon />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
