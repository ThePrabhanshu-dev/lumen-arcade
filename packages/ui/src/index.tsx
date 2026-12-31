import type { ReactNode } from 'react';

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="lumen-eyebrow">{children}</p>;
}

export function Pill({
  children,
  tone = 'neutral',
}: {
  children: ReactNode;
  tone?: 'neutral' | 'sun' | 'mint' | 'coral';
}) {
  return <span className={`lumen-pill lumen-pill--${tone}`}>{children}</span>;
}

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="lumen-brand" aria-label="Lumen Arcade">
      <svg viewBox="0 0 36 36" width="34" height="34" aria-hidden="true" focusable="false">
        <rect x="2" y="2" width="32" height="32" rx="10" fill="currentColor" />
        <path d="M10 22.5 18 9l8 13.5H10Z" fill="var(--lumen-paper-raised)" />
        <circle cx="18" cy="24.5" r="3.2" fill="var(--lumen-sun)" />
      </svg>
      {!compact ? (
        <span className="lumen-brand__word">
          Lumen <em>Arcade</em>
        </span>
      ) : null}
    </span>
  );
}
