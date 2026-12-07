export function Arrow({ dir = 'ne' }: { dir?: 'ne' | 'e' | 's' | 'w' }) {
  const rot = { ne: 0, e: 45, s: 135, w: 225 }[dir];
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" style={{ transform: `rotate(${rot}deg)` }}>
      <path d="M4 12 12 4M5.5 4H12v6.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Star({ className = 'star' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 0c.5 4.2 3.8 7.5 8 8-4.2.5-7.5 3.8-8 8-.5-4.2-3.8-7.5-8-8 4.2-.5 7.5-3.8 8-8Z" fill="currentColor" />
    </svg>
  );
}

/** The Wispa signal: three arcs, as in the logo. */
export function Signal({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 40 26" aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round">
      <path d="M3 9.5a24 24 0 0 1 34 0" strokeWidth="3.4" />
      <path d="M9.5 15.5a15 15 0 0 1 21 0" strokeWidth="3.4" />
      <path d="M15.5 21.5a6.5 6.5 0 0 1 9 0" strokeWidth="3.4" />
    </svg>
  );
}

/** Wordmark built from type, matching the supplied logo (swap for the vector logo when available). */
export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className={`logo${compact ? ' logo--compact' : ''}`}>
      <span className="logo__word">
        Wi<span className="logo__s">S<Signal className="logo__sig" /></span>PA
      </span>
      <small>Digital</small>
    </span>
  );
}
