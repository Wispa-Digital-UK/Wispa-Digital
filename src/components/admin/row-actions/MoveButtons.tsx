"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { MoveButtonsProps } from "@/types/admin";
import type { MoveDirection } from "@/types/common";

const buttonClass =
  "grid size-7 place-items-center rounded-md text-ink-500 transition-colors duration-150 hover:bg-ink-100 hover:text-ink-900 disabled:pointer-events-none disabled:opacity-25";

/** Up/down buttons for manual ordering. */
export function MoveButtons({ action, isFirst, isLast, label }: MoveButtonsProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const run = (direction: MoveDirection) =>
    startTransition(async () => {
      await action(direction);
      router.refresh();
    });
  return (
    <span className="inline-flex rounded-lg border border-line bg-card p-px shadow-xs">
      <button type="button" className={buttonClass} disabled={pending || isFirst} onClick={() => run("up")} aria-label={`Move ${label} up`}>
        <ArrowUp className="size-4" aria-hidden="true" />
      </button>
      <button type="button" className={buttonClass} disabled={pending || isLast} onClick={() => run("down")} aria-label={`Move ${label} down`}>
        <ArrowDown className="size-4" aria-hidden="true" />
      </button>
    </span>
  );
}
