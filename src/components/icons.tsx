import type { ReactNode } from 'react';
import type { Instrument } from '../types';

function Glyph({
  className = 'h-7 w-7',
  children,
  filled = false,
}: {
  className?: string;
  children: ReactNode;
  filled?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function GuitarIcon({ className }: { className?: string }) {
  return (
    <Glyph className={className}>
      <path d="M12.4 2.4h7.2l1 2.3H11.4z" />
      <circle cx="10.7" cy="3.3" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="21.3" cy="3.3" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="10.7" cy="4.7" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="21.3" cy="4.7" r="0.9" fill="currentColor" stroke="none" />
      <path d="M16 4.7v7.6" strokeWidth="2.2" />
      <path d="M9.6 16.4c.4-2.2 2.8-3.6 6.4-3.6s6 1.4 6.4 3.6c.5 2.6-.2 5.2-1.8 6.8-1.3 1.3-3 2-4.6 2s-3.3-.7-4.6-2c-1.6-1.6-2.3-4.2-1.8-6.8z" />
      <circle cx="16" cy="18.6" r="1.55" />
    </Glyph>
  );
}

export function BassIcon({ className }: { className?: string }) {
  return (
    <Glyph className={className}>
      <path d="M11.2 2.2h9.6l.6 1.6H10.6z" />
      <circle cx="12.4" cy="3.1" r="0.75" fill="currentColor" stroke="none" />
      <circle cx="15" cy="3.1" r="0.75" fill="currentColor" stroke="none" />
      <circle cx="17.6" cy="3.1" r="0.75" fill="currentColor" stroke="none" />
      <circle cx="20.2" cy="3.1" r="0.75" fill="currentColor" stroke="none" />
      <path d="M16 3.8v10.4" strokeWidth="2.3" />
      <path d="M11.2 18.2c.2-2 2-3.2 4.8-3.2 3.1 0 5.2 1.5 5.6 3.6.4 2.2-.6 4.6-2.4 6.1-1.2 1-2.6 1.5-4 1.4-2.2-.1-3.8-1.6-4.4-3.6-.4-1.4-.2-3 .4-4.3z" />
    </Glyph>
  );
}

export function KeysIcon({ className }: { className?: string }) {
  return (
    <Glyph className={className}>
      <rect x="3.5" y="8" width="25" height="16" rx="2.4" />
      <path d="M8.4 8v9.4M13.3 8v9.4M18.2 8v9.4M23.1 8v9.4" strokeWidth="1" />
      <rect x="7.1" y="8" width="2.7" height="9.6" rx="0.4" fill="currentColor" stroke="none" />
      <rect x="12" y="8" width="2.7" height="9.6" rx="0.4" fill="currentColor" stroke="none" />
      <rect x="21.8" y="8" width="2.7" height="9.6" rx="0.4" fill="currentColor" stroke="none" />
    </Glyph>
  );
}

export function DrumsIcon({ className }: { className?: string }) {
  return (
    <Glyph className={className}>
      <ellipse cx="8.2" cy="8.4" rx="3.3" ry="1.15" />
      <ellipse cx="8.2" cy="10.2" rx="3.3" ry="1.15" />
      <path d="M8.2 6.6v2" />
      <ellipse cx="20.4" cy="14.2" rx="4.6" ry="2.3" />
      <path d="M15.8 14.2h9.2" />
      <ellipse cx="15.2" cy="23.2" rx="7.2" ry="4.4" />
      <ellipse cx="15.2" cy="22.2" rx="4.2" ry="1.7" />
    </Glyph>
  );
}

const ICONS = {
  guitar: GuitarIcon,
  bass: BassIcon,
  keys: KeysIcon,
  drums: DrumsIcon,
} as const;

export function InstrumentIcon({ id, className }: { id: Instrument; className?: string }) {
  const Icon = ICONS[id];
  return <Icon className={className} />;
}

export function HomeTabIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 11.2 12 4.5l8 6.7V20a1 1 0 0 1-1 1h-5.1v-5.6H10.1V21H5a1 1 0 0 1-1-1v-8.8Z" />
    </svg>
  );
}

export function LearnTabIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 6.2c-1.8-1.2-4.1-1.9-6.5-1.9v13.2c2.4 0 4.7.7 6.5 1.9 1.8-1.2 4.1-1.9 6.5-1.9V4.3c-2.4 0-4.7.7-6.5 1.9Z" />
      <path d="M12 6.2v13.2" />
    </svg>
  );
}

export function PracticeTabIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8.2 20.5h7.6L12.4 4.8 8.2 20.5Z" />
      <path d="M12.4 5.2 16.6 10" />
      <path d="M7.2 20.5h9.6" />
    </svg>
  );
}
