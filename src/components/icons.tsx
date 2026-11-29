// Small inline icon set (stroke icons, 24px grid).
type P = { className?: string };
const base = (d: React.ReactNode, className = "h-6 w-6") => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
    {d}
  </svg>
);
export const HomeIcon = ({ className }: P) => base(<><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /></>, className);
export const BooksIcon = ({ className }: P) => base(<><path d="M4 4h5v16H4zM10 4h5v16h-5z" /><path d="m16 5 4 1-3 14-4-1" /></>, className);
export const CardsIcon = ({ className }: P) => base(<><rect x="3" y="6" width="14" height="14" rx="2" /><path d="M7 3h12a2 2 0 0 1 2 2v12" /></>, className);
export const TargetIcon = ({ className }: P) => base(<><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></>, className);
export const TimerIcon = ({ className }: P) => base(<><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2 2M9 2h6" /></>, className);
export const GearIcon = ({ className }: P) => base(<><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>, className);
export const UpIcon = ({ className = "h-4 w-4" }: P) => base(<path d="m6 15 6-6 6 6" />, className);
export const DownIcon = ({ className = "h-4 w-4" }: P) => base(<path d="m6 9 6 6 6-6" />, className);
export const ChevronRight = ({ className = "h-5 w-5" }: P) => base(<path d="m9 6 6 6-6 6" />, className);
export const BackIcon = ({ className = "h-5 w-5" }: P) => base(<path d="m15 6-6 6 6 6" />, className);
export const PlusIcon = ({ className = "h-5 w-5" }: P) => base(<path d="M12 5v14M5 12h14" />, className);
export const ArchiveIcon = ({ className = "h-4 w-4" }: P) => base(<><rect x="3" y="4" width="18" height="4" rx="1" /><path d="M5 8v11h14V8M10 12h4" /></>, className);
export const EditIcon = ({ className = "h-4 w-4" }: P) => base(<path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4" />, className);
export const TrashIcon = ({ className = "h-4 w-4" }: P) => base(<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />, className);
