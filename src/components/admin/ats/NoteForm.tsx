"use client";

import { SendHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef } from "react";
import { addApplicationNoteAction } from "@/app/admin/(shell)/applications/actions";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import type { NoteFormProps } from "@/types/admin";

/** Adds a private team note to an applicant. Ctrl/⌘ Enter sends it; the page then refreshes, which reloads the drawer's notes. */
export function NoteForm({ applicationId }: NoteFormProps) {
  const [state, action, pending] = useActionState(addApplicationNoteAction.bind(null, applicationId), null);
  const form = useRef<HTMLFormElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!state?.ok) return;
    form.current?.reset();
    router.refresh();
  }, [state, router]);

  const error = state && !state.ok ? (state.fieldErrors?.body?.[0] ?? state.message) : null;

  return (
    <form ref={form} action={action} className="rounded-xl border border-ink-950/10 bg-ink-950/[0.03] p-2 transition-colors duration-150 focus-within:border-teal-400/50">
      <label htmlFor={`note-${applicationId}`} className="sr-only">
        Add a note
      </label>
      <Textarea
        id={`note-${applicationId}`}
        name="body"
        rows={3}
        maxLength={4000}
        required
        placeholder="Add a note for the team… (interview feedback, next steps)"
        aria-invalid={error ? true : undefined}
        className="resize-none border-0 bg-transparent shadow-none focus:ring-0"
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) event.currentTarget.form?.requestSubmit();
        }}
      />
      <div className="flex items-center justify-between gap-3 px-1 pt-1">
        <p className={error ? "text-xs text-danger-600" : "text-[11px] text-ink-400"} role={error ? "alert" : undefined}>
          {error ?? "Only admins can see notes."}
        </p>
        <Button type="submit" size="sm" disabled={pending}>
          <SendHorizontal aria-hidden="true" /> {pending ? "Adding…" : "Add note"}
        </Button>
      </div>
    </form>
  );
}
