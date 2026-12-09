type P = { className?: string };

const base = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export const Icon = {
  instagram: ({ className }: P) => (
    <svg {...base} className={className}>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </svg>
  ),
  youtube: ({ className }: P) => (
    <svg {...base} className={className}>
      <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
      <path d="M10 9.5v5l4.5-2.5z" fill="currentColor" />
    </svg>
  ),
  spotify: ({ className }: P) => (
    <svg {...base} className={className}>
      <circle cx="12" cy="12" r="9.5" />
      <path d="M7 9.5c3.5-1 7-.7 10 1" />
      <path d="M7.5 12.8c2.8-.7 5.6-.5 8 .9" />
      <path d="M8 15.8c2.2-.5 4.3-.3 6.2.7" />
    </svg>
  ),
  tiktok: ({ className }: P) => (
    <svg {...base} className={className}>
      <path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5" />
      <path d="M14 3c.4 2.4 2 4 4.5 4.2" />
    </svg>
  ),
  applemusic: ({ className }: P) => (
    <svg {...base} className={className}>
      <path d="M9 18V6l10-2v12" />
      <circle cx="6.5" cy="18" r="2.5" />
      <circle cx="16.5" cy="16" r="2.5" />
    </svg>
  ),
  mail: ({ className }: P) => (
    <svg {...base} className={className}>
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  ),
  arrow: ({ className }: P) => (
    <svg {...base} className={className}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  ),
  play: ({ className }: P) => (
    <svg {...base} className={className}>
      <path d="M8 5.5v13l11-6.5z" fill="currentColor" />
    </svg>
  ),
  close: ({ className }: P) => (
    <svg {...base} className={className}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  ),
  pin: ({ className }: P) => (
    <svg {...base} className={className}>
      <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </svg>
  ),
};

export function Gem({ className = "" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
      <path d="M6 3h12l4 6-10 12L2 9z" />
      <path d="M2 9h20M9 3 7 9l5 12 5-12-2-6" />
    </svg>
  );
}
