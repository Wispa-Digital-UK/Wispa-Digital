import type { CSSProperties } from 'react';

/** Button and link label whose letters roll up one after another on hover.
    Screen readers get the plain text; the letters are decorative. */
export default function Roll({ text }: { text: string }) {
  return (
    <span className="roll">
      <span className="vh">{text}</span>
      <span className="roll__in" aria-hidden="true">
        {Array.from(text).map((c, i) => (
          <span key={i} className="roll__c" data-c={c} style={{ '--i': i } as CSSProperties}>{c}</span>
        ))}
      </span>
    </span>
  );
}
