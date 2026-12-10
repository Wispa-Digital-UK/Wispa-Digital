"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { setApplicationStatusAction } from "@/app/admin/(shell)/applications/actions";
import { ApplicantCard } from "@/components/admin/ats/ApplicantCard";
import { atsStages } from "@/config/ats";
import { moveOnBoard } from "@/lib/ats";
import { cn } from "@/lib/utils";
import type { AtsBoardProps, AtsDrag } from "@/types/admin";
import { APPLICATION_STATUSES, type ApplicationStatus } from "@/types/models/inbox";

/**
 * The hiring board: a column per stage. Drag a card to another column to move the applicant;
 * the move shows at once and saves in the background. Keyboard users open the card and pick
 * the stage in its drawer.
 */
export function AtsBoard({ board, counts, openHref, received, stageHref }: AtsBoardProps) {
  const router = useRouter();
  const [state, move] = useOptimistic({ board, counts }, moveOnBoard);
  const [, startTransition] = useTransition();
  const [over, setOver] = useState<ApplicationStatus | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const drag = useRef<AtsDrag | null>(null);

  const drop = (to: ApplicationStatus) => {
    const current = drag.current;
    drag.current = null;
    setOver(null);
    setDraggingId(null);
    if (!current || current.from === to) return;
    startTransition(async () => {
      move({ id: current.id, to });
      const result = await setApplicationStatusAction(current.id, to);
      setError(result.ok ? null : result.message);
      router.refresh();
    });
  };

  return (
    <div>
      {error ? (
        <p role="alert" className="mb-3 rounded-xl bg-danger-50 px-4 py-2.5 text-sm text-danger-600">
          {error}
        </p>
      ) : null}
      <div className="-mx-1 grid auto-cols-[minmax(264px,1fr)] grid-flow-col gap-4 overflow-x-auto px-1 pb-3">
        {APPLICATION_STATUSES.map((status) => {
          const stage = atsStages[status];
          const items = state.board[status];
          const total = state.counts[status];
          return (
            <section
              key={status}
              aria-labelledby={`stage-${status}`}
              onDragOver={(event) => {
                if (!drag.current) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                if (over !== status) setOver(status);
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(null);
              }}
              onDrop={(event) => {
                event.preventDefault();
                drop(status);
              }}
              className={cn(
                "flex min-h-[420px] flex-col rounded-3xl border border-transparent bg-card/55 p-2.5 ring-1 ring-line transition-[background-color,box-shadow] duration-200",
                over === status && "bg-accent-50/80 ring-2 ring-accent-300",
              )}
            >
              <header className="flex items-center gap-2 px-2 pt-1.5 pb-3">
                <span className={cn("size-2 rounded-full", stage.dot)} aria-hidden="true" />
                <h2 id={`stage-${status}`} className="text-[13px] font-semibold text-ink-950">
                  {stage.label}
                </h2>
                <span className="rounded-full bg-card px-2 py-0.5 text-[11px] font-semibold text-ink-600 tabular-nums ring-1 ring-line">{total}</span>
                <span className="ml-auto truncate text-[11px] text-ink-400">{stage.hint}</span>
              </header>
              <ul className="flex flex-1 flex-col gap-2.5">
                {items.map((application) => (
                  <li
                    key={application.id}
                    draggable
                    onDragStart={(event) => {
                      drag.current = { id: application.id, from: status };
                      event.dataTransfer.effectAllowed = "move";
                      event.dataTransfer.setData("text/plain", application.name);
                      setDraggingId(application.id);
                    }}
                    onDragEnd={() => {
                      drag.current = null;
                      setOver(null);
                      setDraggingId(null);
                    }}
                    className="cursor-grab active:cursor-grabbing"
                  >
                    <ApplicantCard
                      application={application}
                      href={openHref[application.id] ?? `/admin/applications?open=${application.id}`}
                      received={received[application.id] ?? ""}
                      dragging={draggingId === application.id}
                    />
                  </li>
                ))}
                {items.length === 0 ? (
                  <li className="grid flex-1 place-items-center rounded-2xl border border-dashed border-ink-200 px-4 py-10 text-center text-xs text-ink-400">
                    Drop an applicant here
                  </li>
                ) : null}
              </ul>
              {total > items.length ? (
                <Link
                  href={stageHref[status]}
                  className="mt-2.5 inline-flex h-9 items-center justify-center gap-1.5 rounded-xl text-xs font-medium text-accent-700 transition-colors hover:bg-card"
                >
                  View all {total} <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              ) : null}
            </section>
          );
        })}
      </div>
    </div>
  );
}
