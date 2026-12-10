"use client";

/** A field with no value: a muted dash, read as "Not set". */
export function EmptyValue() {
  return (
    <>
      <span aria-hidden="true" className="text-ink-400">
        —
      </span>
      <span className="sr-only">Not set</span>
    </>
  );
}
