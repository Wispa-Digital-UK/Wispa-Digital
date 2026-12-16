import { Trash2 } from "lucide-react";
import { ActionButton } from "@/components/admin/row-actions";
import { formatDateTime } from "@/lib/utils";
import type { NoteListProps } from "@/types/admin";

/** A record's team notes, newest first. People can delete their own; admins can delete any. */
export function NoteList({ notes, actorId, canDeleteAny, deleteAction }: NoteListProps) {
  if (notes.length === 0) return null;
  return (
    <ol className="mb-4 space-y-3">
      {notes.map((note) => (
        <li key={note.id} className="group rounded-xl bg-ink-950/[0.03] px-4 py-3 ring-1 ring-ink-950/[0.06]">
          <div className="flex items-center gap-2 text-xs text-ink-500">
            <span className="font-semibold text-ink-800">{note.authorName ?? "Former admin"}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={new Date(note.createdAt).toISOString()}>{formatDateTime(note.createdAt)}</time>
            {canDeleteAny || note.authorId === actorId ? (
              <ActionButton
                action={deleteAction.bind(null, note.id)}
                variant="ghost"
                size="sm"
                ariaLabel="Delete note"
                className="-my-1 ml-auto size-7 px-0 opacity-60 group-hover:opacity-100"
                confirm={{ title: "Delete this note?", body: "It will be removed for everyone." }}
              >
                <Trash2 aria-hidden="true" />
              </ActionButton>
            ) : null}
          </div>
          <p className="mt-1.5 text-sm leading-6 whitespace-pre-wrap text-ink-800">{note.body}</p>
        </li>
      ))}
    </ol>
  );
}
