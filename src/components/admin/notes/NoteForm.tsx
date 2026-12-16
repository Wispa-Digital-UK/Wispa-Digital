"use client";

import { SendHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useId, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import type { NoteFormProps } from "@/types/admin";

/** Adds a private team note to a record. Ctrl/⌘ Enter sends it; the page then refreshes, which reloads the notes. */
export function NoteForm({ action, placeholder = "Add a note for the team…" }: NoteFormProps) {
  const [state, dispatch, pending] = useActionState(action, null);
  const form = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const id = useId();

  useEffect(() => {
    if (!state?.ok) return;
    form.current?.reset();
    router.refresh();
  }, [state, router]);

  const error = state && !state.ok ? (state.fieldErrors?.body?.[0] ?? state.message) : null;

  return (
    <form ref={form} action={dispatch} className="rounded-xl border border-ink-950/10 bg-ink-950/[0.03] p-2 transition-colors duration-150 focus-within:border-teal-400/50">
      <label htmlFor={id} className="sr-only">
        Add a note
      </label>
      <Textarea
        id={id}
        name="body"
        rows={3}
        maxLength={4000}
        required
        placeholder={placeholder}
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
