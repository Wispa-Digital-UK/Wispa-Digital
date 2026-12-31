import type { DragNoteProps } from "@/types/admin";

/** For screen readers: how to reorder a list, and what the last move did. */
export function DragNote({ id, announcement }: DragNoteProps) {
  return (
    <>
      <p id={id} hidden>
        Drag to change the order, or press the arrow keys.
      </p>
      <p className="sr-only" role="status">
        {announcement}
      </p>
    </>
  );
}
