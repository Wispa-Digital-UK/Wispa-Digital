"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { taskStages } from "@/config/projects";
import type { TaskQuickAddProps } from "@/types/admin";

/** A title box at the foot of a column: type and press Enter to add a task there. */
export function TaskQuickAdd({ action, status }: TaskQuickAddProps) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      ref={formRef}
      className="px-2.5 pb-2.5"
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        if (pending || !String(formData.get("title") ?? "").trim()) return;
        startTransition(async () => {
          const result = await action(null, formData);
          setError(result.ok ? null : result.message);
          if (result.ok) {
            formRef.current?.reset();
            // Stay in the box, so several tasks can be typed one after another.
            formRef.current?.querySelector<HTMLInputElement>("input[name='title']")?.focus();
          }
          router.refresh();
        });
      }}
    >
      <input type="hidden" name="status" value={status} />
      <label className="flex h-9 items-center gap-2 rounded-lg px-2.5 text-ink-500 ring-1 ring-transparent transition-colors ring-inset focus-within:bg-card focus-within:ring-line hover:bg-ink-950/[0.04]">
        <Plus className="size-3.5 shrink-0" aria-hidden="true" />
        <span className="sr-only">Add a task to {taskStages[status].label}</span>
        <input
          name="title"
          maxLength={200}
          readOnly={pending}
          aria-busy={pending || undefined}
          placeholder={pending ? "Adding…" : "Add a task"}
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent text-[13px] text-ink-900 outline-none placeholder:text-ink-500"
        />
      </label>
      {error ? (
        <p className="mt-1 px-1 text-xs text-danger-600" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}
