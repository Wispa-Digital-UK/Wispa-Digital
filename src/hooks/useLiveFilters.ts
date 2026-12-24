"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState, useTransition } from "react";
import type { ListQuery } from "@/types/admin";

/** The filters as one comparable string, whatever order they come in; empty ones are left out. */
const signature = (values: Iterable<[string, unknown]>) =>
  [...values]
    .filter(([, value]) => value !== undefined && value !== "")
    .map(([name, value]) => `${name}=${value}`)
    .sort()
    .join("&");

/** How long to wait after a change: typing settles first, a choice from a list goes at once. */
const waitFor = (field: EventTarget) => (field instanceof HTMLInputElement ? (field.type === "date" ? 600 : 350) : 0);

/**
 * Shows a filter form's results as it changes, without a button and without reloading the page. `values` is what the
 * page is showing: when that is something this form didn't ask for (Reset, a tab, the back button), `version` changes,
 * so the fields can be remounted with it.
 */
export function useLiveFilters(path: string, values: ListQuery) {
  const router = useRouter();
  const shown = signature(Object.entries(values));
  const [seen, setSeen] = useState(shown);
  const [asked, setAsked] = useState(shown);
  const [version, setVersion] = useState(0);
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Not while results are on their way: an earlier search landing late must not undo what is being typed.
  if (!pending && shown !== seen) {
    setSeen(shown);
    if (shown !== asked) {
      setAsked(shown);
      setVersion(version + 1);
    }
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  const show = (form: HTMLFormElement) => {
    clearTimeout(timer.current);
    // A date still being typed, such as year 0002.
    if (!form.checkValidity()) return;
    const params = new URLSearchParams();
    for (const [name, value] of new FormData(form)) if (typeof value === "string" && value.trim()) params.set(name, value.trim());
    const next = signature(params);
    if (next === asked) return;
    setAsked(next);
    startTransition(() => router.replace(`${path}${params.size ? `?${params}` : ""}`, { scroll: false }));
  };

  return {
    pending,
    version,
    /** For the Reset link: drops a change that hasn't gone yet, and one whose results are still coming. */
    onReset: () => {
      clearTimeout(timer.current);
      if (!pending) return;
      setAsked(shown);
      setVersion(version + 1);
    },
    onChange: (event: FormEvent<HTMLFormElement>) => {
      const form = event.currentTarget;
      clearTimeout(timer.current);
      timer.current = setTimeout(() => show(form), waitFor(event.target));
    },
    onSubmit: (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      show(event.currentTarget);
    },
  };
}
