import Link from "next/link";
import { BackIcon } from "./icons";

export function PageHeader({
  title,
  subtitle,
  back,
  action,
  colour,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  back?: string;
  action?: React.ReactNode;
  colour?: string;
}) {
  return (
    <header className="mb-5 flex items-start gap-2">
      {back && (
        <Link href={back} className="btn-icon -ml-2 mt-0.5 shrink-0" aria-label="Back">
          <BackIcon />
        </Link>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          {colour && <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: colour }} />}
          <span className="truncate">{title}</span>
        </h1>
        {subtitle && <div className="mt-0.5 text-sm text-zinc-500">{subtitle}</div>}
      </div>
      {action}
    </header>
  );
}

export function Skeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="space-y-3" aria-busy>
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className="h-16 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
      ))}
    </div>
  );
}
